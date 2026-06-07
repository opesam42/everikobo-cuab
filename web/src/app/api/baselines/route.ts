import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { dumpBaselines, restoreBaselines } from "@/lib/ml";

// POST /api/baselines/sync — dump ML state and persist to Supabase
// Called after every fraud check so baselines survive ML service restarts
export async function POST() {
  const supabase = createAdminClient();

  let baselines;
  try {
    baselines = await dumpBaselines();
  } catch (err) {
    return NextResponse.json(
      { error: `Could not dump baselines: ${(err as Error).message}` },
      { status: 503 }
    );
  }

  if (!baselines.length) {
    return NextResponse.json({ synced: 0 });
  }

  // Upsert each category row — update mean/variance/count if category exists
  const { error } = await supabase.from("baselines").upsert(
    baselines.map((b) => ({
      category: b.category,
      mean: b.mean,
      variance: b.variance,
      count: b.count,
      saved_at: new Date().toISOString(),
    })),
    { onConflict: "category" }
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ synced: baselines.length });
}

// GET /api/baselines/restore — load from Supabase and push to ML service
// Call this once after the ML service (re)starts
export async function GET(request: NextRequest) {
  // Require the cron secret so only trusted callers can trigger a restore
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json({ error: "CRON_SECRET not configured" }, { status: 500 });
  }
  const secret = request.headers.get("x-cron-secret");
  if (secret !== cronSecret) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("baselines")
    .select("category, mean, variance, count");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data?.length) {
    return NextResponse.json({ restored: 0, message: "No saved baselines" });
  }

  try {
    await restoreBaselines(data);
  } catch (err) {
    return NextResponse.json(
      { error: `ML restore failed: ${(err as Error).message}` },
      { status: 503 }
    );
  }

  return NextResponse.json({ restored: data.length });
}
