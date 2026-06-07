import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { computeScore } from "@/lib/ml";
import { computeConsistencyRatio, groupTransactionsByDate } from "@/lib/utils";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Fetch all active transactions
  const { data: transactions, error } = await supabase
    .from("transactions")
    .select("date, type, amount, category")
    .eq("user_id", user.id)
    .eq("status", "active")
    .order("date", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (!transactions || transactions.length === 0) {
    return NextResponse.json(
      { error: "Not enough records. Add at least 30 days of transactions." },
      { status: 422 }
    );
  }

  const income = transactions.filter((t) => t.type === "income");
  const expenses = transactions.filter((t) => t.type === "expense");

  const totalRevenue = income.reduce((s, t) => s + t.amount, 0);
  const totalExpenses = expenses.reduce((s, t) => s + t.amount, 0);

  // COGS proxy — inventory + transport expense categories
  const totalCogs = expenses
    .filter((t) => ["inventory", "transport"].includes(t.category))
    .reduce((s, t) => s + t.amount, 0);

  const dailyMap = groupTransactionsByDate(income);
  const dailyRevenues = dailyMap.map((d) => d.income);
  const consistencyRatio = computeConsistencyRatio(dailyRevenues);

  // Count distinct dates tracked
  const uniqueDates = new Set(transactions.map((t) => t.date));
  const daysTracked = uniqueDates.size;

  let scoreResult;
  try {
    scoreResult = await computeScore({
      trader_id: user.id,
      daily_revenues: dailyRevenues,
      total_revenue: totalRevenue,
      total_cogs: totalCogs,
      total_expenses: totalExpenses,
      consistency_ratio: consistencyRatio,
      days_tracked: daysTracked,
    });
  } catch (err) {
    return NextResponse.json(
      { error: `ML service unavailable: ${(err as Error).message}` },
      { status: 503 }
    );
  }

  // Persist updated score on user profile
  await supabase
    .from("users")
    .update({
      obsidian_score: scoreResult.everiscore ?? null,
      score_tier: scoreResult.tier,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  return NextResponse.json(scoreResult);
}
