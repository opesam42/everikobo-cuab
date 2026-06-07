import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkFraud, dumpBaselines } from "@/lib/ml";
import { groupTransactionsByDate } from "@/lib/utils";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [{ data: transactions }, { data: scans }, { data: profile }] =
    await Promise.all([
      supabase
        .from("transactions")
        .select("date, type, amount, source, created_at")
        .eq("user_id", user.id)
        .eq("status", "active")
        .order("date", { ascending: true }),
      supabase
        .from("notebook_scans")
        .select("created_at, ai_output")
        .eq("user_id", user.id),
      supabase.from("users").select("trade_type").eq("id", user.id).single(),
    ]);

  if (!transactions?.length) {
    return NextResponse.json({ error: "No transactions to check" }, { status: 422 });
  }

  const income = transactions.filter((t) => t.type === "income");
  const expenses = transactions.filter((t) => t.type === "expense");
  const totalRevenue = income.reduce((s, t) => s + t.amount, 0);
  const totalExpenses = expenses.reduce((s, t) => s + t.amount, 0);
  const dailyRevenues = groupTransactionsByDate(income).map((d) => d.income);
  const notebookAvgDaily =
    dailyRevenues.length > 0
      ? dailyRevenues.reduce((s, v) => s + v, 0) / dailyRevenues.length
      : 0;

  const uploadHistory =
    scans?.flatMap((scan) => {
      const extracted =
        (scan.ai_output as { transactions?: Array<{ date: string }> })
          ?.transactions ?? [];
      return extracted.map((t) => ({
        transaction_date: t.date,
        uploaded_at: scan.created_at,
      }));
    }) ?? [];

  let fraudResult;
  try {
    fraudResult = await checkFraud({
      trader_id: user.id,
      daily_revenues: dailyRevenues,
      total_revenue: totalRevenue,
      total_expenses: totalExpenses,
      trader_category: profile?.trade_type ?? "general_trade",
      upload_history: uploadHistory,
      notebook_revenue_daily_avg: notebookAvgDaily,
      digital_payment_sources: [],
    });
  } catch (err) {
    return NextResponse.json(
      { error: `ML service unavailable: ${(err as Error).message}` },
      { status: 503 }
    );
  }

  // Persist fraud check — uses new schema (trader_id, expense_anomaly, checked_at)
  const admin = createAdminClient();
  await admin.from("fraud_checks").insert({
    trader_id: user.id,
    penalty_multiplier: fraudResult.penalty_multiplier,
    expense_anomaly: fraudResult.expense_anomaly,
    expense_flag: fraudResult.expense_flag,
    integrity_score: fraudResult.integrity_score,
    flag_count: fraudResult.flag_count,
    fraud_flags: fraudResult.fraud_flags as unknown[],
  });

  // Flag suspicious scanned transactions when there are HIGH severity findings
  const hasHighFlags = fraudResult.fraud_flags.some((f) => f.severity === "HIGH");
  if (hasHighFlags) {
    await supabase
      .from("transactions")
      .update({ status: "flagged" })
      .eq("user_id", user.id)
      .eq("status", "active")
      .eq("source", "scan");
  }

  // Sync updated baseline state back to Supabase so it survives ML service restarts
  // Fire-and-forget — don't block the response if this fails
  dumpBaselines()
    .then((baselines) => {
      if (!baselines.length) return;
      return admin.from("baselines").upsert(
        baselines.map((b) => ({
          category: b.category,
          mean: b.mean,
          variance: b.variance,
          count: b.count,
          saved_at: new Date().toISOString(),
        })),
        { onConflict: "category" }
      );
    })
    .catch((err) => console.error("[fraud] baseline sync failed:", err));

  return NextResponse.json(fraudResult);
}
