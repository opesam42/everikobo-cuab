import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { ChatMessage } from "@/types";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const CHAT_MODEL = "llama-3.3-70b-versatile";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const {
    question,
    history = [],
  }: { question: string; history: ChatMessage[] } = await request.json();

  if (!question?.trim()) {
    return NextResponse.json({ error: "Question is required" }, { status: 400 });
  }

  // Fetch trader's context in parallel
  const [{ data: profile }, { data: transactions }] = await Promise.all([
    supabase.from("users").select("*").eq("id", user.id).single(),
    supabase
      .from("transactions")
      .select("date, type, category, description, amount, source")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("date", { ascending: false })
      .limit(150),
  ]);

  const income = transactions?.filter((t) => t.type === "income") ?? [];
  const expenses = transactions?.filter((t) => t.type === "expense") ?? [];

  const totalIncome = income.reduce((s, t) => s + t.amount, 0);
  const totalExpenses = expenses.reduce((s, t) => s + t.amount, 0);
  const netProfit = totalIncome - totalExpenses;

  const byCategory = (list: typeof income) =>
    list.reduce((acc: Record<string, number>, t) => {
      acc[t.category] = (acc[t.category] ?? 0) + t.amount;
      return acc;
    }, {});

  const systemPrompt = `You are a financial advisor helping ${profile?.full_name ?? "a trader"}, who runs a ${profile?.trade_type ?? "small"} business in ${profile?.location ?? "Nigeria"}.

FINANCIAL SUMMARY (last ${transactions?.length ?? 0} records):
- Total Income:   ₦${totalIncome.toLocaleString()}
- Total Expenses: ₦${totalExpenses.toLocaleString()}
- Net Profit:     ₦${netProfit.toLocaleString()}
- Gross Margin:   ${totalIncome > 0 ? ((netProfit / totalIncome) * 100).toFixed(1) : 0}%
- Credit Tier:    ${profile?.score_tier ?? "Not yet scored"}

INCOME BY CATEGORY:
${Object.entries(byCategory(income)).map(([c, a]) => `- ${c}: ₦${a.toLocaleString()}`).join("\n") || "- None yet"}

EXPENSES BY CATEGORY:
${Object.entries(byCategory(expenses)).map(([c, a]) => `- ${c}: ₦${a.toLocaleString()}`).join("\n") || "- None yet"}

LAST 10 TRANSACTIONS:
${
  transactions
    ?.slice(0, 10)
    .map(
      (t) =>
        `- ${t.date} | ${t.type.toUpperCase()} | ${t.description ?? t.category} | ₦${t.amount.toLocaleString()}`
    )
    .join("\n") ?? "None"
}

Give practical, actionable advice grounded in their actual numbers. Be conversational and encouraging — these are informal traders, not accountants. Keep answers concise. Always reply in the same language the user wrote in.`;

  // Build messages array — history + current question
  const messages = [
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: question },
  ];

  // Call Groq with streaming enabled — same pattern as Everikobo advisor.ts
  const groqRes = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: CHAT_MODEL,
      messages: [{ role: "system", content: systemPrompt }, ...messages],
      max_tokens: 1024,
      stream: true,
    }),
  });

  if (!groqRes.ok) {
    const err = await groqRes.text().catch(() => "");
    return NextResponse.json(
      { error: `Groq error: ${err}` },
      { status: 502 }
    );
  }

  // Forward the SSE stream from Groq to the browser, extracting text deltas
  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      const reader = groqRes.body!.getReader();
      const decoder = new TextDecoder();

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });

          // Groq SSE format: "data: {...}\n\n"
          for (const line of chunk.split("\n")) {
            const trimmed = line.replace(/^data: /, "").trim();
            if (!trimmed || trimmed === "[DONE]") continue;

            try {
              const parsed = JSON.parse(trimmed);
              const delta = parsed.choices?.[0]?.delta?.content;
              if (delta) controller.enqueue(encoder.encode(delta));
            } catch {
              // skip malformed SSE lines
            }
          }
        }
      } finally {
        controller.close();
      }
    },
  });

  return new NextResponse(readable, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
      "Transfer-Encoding": "chunked",
    },
  });
}
