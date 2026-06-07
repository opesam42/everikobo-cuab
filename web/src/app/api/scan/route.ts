import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { ExtractedTransaction } from "@/types";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const VISION_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct";

const SYSTEM_PROMPT = `You are a financial document extraction AI for Nigerian small businesses.
Extract ALL transactions from this notebook page. The page may be in English, Yoruba, Hausa, Pidgin, or a mix.
Handle Nigerian shorthand: N5k = 5000, 2.5k = 2500, 1M = 1000000.

Return ONLY a valid JSON object:
{
  "transactions": [
    {
      "date": "YYYY-MM-DD",
      "type": "income" or "expense",
      "description": "short plain-English label",
      "amount": 5000,
      "category": one of [sales, inventory, transport, rent, utilities, wages, other],
      "confidence": 0.95
    }
  ],
  "overall_confidence": 0.9,
  "notes": "observations about quality or ambiguities"
}`;

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("image") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No image provided" }, { status: 400 });
  }

  const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    return NextResponse.json(
      { error: "Only JPEG, PNG, GIF, and WebP images are accepted" },
      { status: 400 }
    );
  }

  const bytes = await file.arrayBuffer();
  const base64 = Buffer.from(bytes).toString("base64");
  const imageUrl = `data:${file.type};base64,${base64}`;

  // Upload original to Supabase storage for audit trail
  const storagePath = `${user.id}/${Date.now()}-${file.name}`;
  const { data: uploadData, error: uploadError } = await supabase.storage
    .from("notebook-scans")
    .upload(storagePath, file, { contentType: file.type, upsert: false });

  if (uploadError) {
    console.error("[scan] storage upload failed:", uploadError.message);
  }

  // Call Groq vision model — same pattern as Everikobo process-document.ts
  const groqRes = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: VISION_MODEL,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image_url",
              image_url: { url: imageUrl },
            },
            {
              type: "text",
              text: SYSTEM_PROMPT,
            },
          ],
        },
      ],
      response_format: { type: "json_object" },
      max_tokens: 1024,
    }),
  });

  if (!groqRes.ok) {
    const err = await groqRes.text().catch(() => "");
    console.error("[scan] Groq error:", err);
    return NextResponse.json(
      { error: "Vision model failed to process the image" },
      { status: 502 }
    );
  }

  const groqData = await groqRes.json();
  const rawText: string = groqData.choices?.[0]?.message?.content ?? "{}";

  let aiOutput: {
    transactions: ExtractedTransaction[];
    overall_confidence: number;
    notes: string;
  };

  try {
    aiOutput = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { error: "AI returned unparseable output", raw: rawText },
      { status: 500 }
    );
  }

  const transactions = Array.isArray(aiOutput.transactions)
    ? aiOutput.transactions
    : [];

  // Persist scan record
  const { data: scan } = await supabase
    .from("notebook_scans")
    .insert({
      user_id: user.id,
      storage_path: uploadData?.path ?? storagePath,
      ai_output: aiOutput as unknown as Record<string, unknown>,
      transactions_extracted: transactions.length,
      confidence_score: aiOutput.overall_confidence ?? 0,
      status: "processed",
    })
    .select("id")
    .single();

  return NextResponse.json({
    scan_id: scan?.id ?? null,
    transactions,
    confidence: aiOutput.overall_confidence ?? 0,
    notes: aiOutput.notes ?? "",
  });
}
