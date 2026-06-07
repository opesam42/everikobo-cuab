import { redirect } from "next/navigation";
import Link from "next/link";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  FileText,
  Camera,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { StatsCard } from "@/components/dashboard/stats-card";
import { ScoreCard } from "@/components/dashboard/score-card";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { TransactionTable } from "@/components/transactions/transaction-table";
import { Button } from "@/components/ui/button";
import { formatNaira } from "@/lib/utils";
import type { User, Transaction } from "@/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) redirect("/login");

  const [{ data: profileRaw }, { data: transactions }] = await Promise.all([
    supabase.from("users").select("*").eq("id", authUser.id).single(),
    supabase
      .from("transactions")
      .select("*")
      .eq("user_id", authUser.id)
      .eq("status", "active")
      .order("date", { ascending: false })
      .limit(500),
  ]);

  const profile = profileRaw as User | null;

  if (!profile?.onboarding_complete) {
    redirect("/onboarding");
  }

  const txList = (transactions ?? []) as Transaction[];
  const income = txList.filter((t) => t.type === "income");
  const expenses = txList.filter((t) => t.type === "expense");

  const totalIncome = income.reduce((s, t) => s + t.amount, 0);
  const totalExpenses = expenses.reduce((s, t) => s + t.amount, 0);
  const netProfit = totalIncome - totalExpenses;
  const grossMargin =
    totalIncome > 0 ? ((netProfit / totalIncome) * 100).toFixed(1) : "0";

  const uniqueDates = new Set(txList.map((t) => t.date));
  const daysTracked = uniqueDates.size;
  const recentTransactions = txList.slice(0, 8);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="page-container space-y-6">
        {txList.length < 10 && (
          <div className="rounded-2xl bg-brand-50 border border-brand-200 px-5 py-4 flex items-start gap-4">
            <Camera className="h-5 w-5 text-brand-700 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-brand-900">
                Scan your first notebook page
              </p>
              <p className="text-xs text-brand-700 mt-0.5">
                Add at least 30 days of records to unlock your EveriScore
                and qualify for loans.
              </p>
            </div>
            <Link href="/scan">
              <Button variant="secondary" size="sm">
                Scan now
              </Button>
            </Link>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            title="Total Income"
            value={formatNaira(totalIncome)}
            subtitle={`${income.length} entries`}
            icon={TrendingUp}
            iconColor="text-success-700"
            iconBg="bg-success-50"
          />
          <StatsCard
            title="Total Expenses"
            value={formatNaira(totalExpenses)}
            subtitle={`${expenses.length} entries`}
            icon={TrendingDown}
            iconColor="text-danger-700"
            iconBg="bg-danger-50"
          />
          <StatsCard
            title="Net Profit"
            value={formatNaira(netProfit)}
            subtitle={`${grossMargin}% margin`}
            icon={DollarSign}
            iconColor={netProfit >= 0 ? "text-success-700" : "text-danger-700"}
            iconBg={netProfit >= 0 ? "bg-success-50" : "bg-danger-50"}
          />
          <StatsCard
            title="Days Tracked"
            value={daysTracked.toString()}
            subtitle={daysTracked < 30 ? `${30 - daysTracked} more to score` : "Eligible for score"}
            icon={FileText}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2">
            <ScoreCard
              score={profile?.obsidian_score ?? null}
              tier={(profile?.score_tier ?? "RED") as "GREEN" | "YELLOW" | "RED"}
              transactionCount={daysTracked}
            />

            <div className="mt-4 grid grid-cols-2 gap-3">
              <Link href="/scan">
                <button className="w-full flex flex-col items-center gap-2 rounded-xl border border-gray-200 bg-white p-4 hover:border-brand-300 hover:bg-brand-50 transition-colors">
                  <Camera className="h-5 w-5 text-brand-700" />
                  <span className="text-xs font-medium text-gray-700">Scan</span>
                </button>
              </Link>
              <Link href="/insights">
                <button className="w-full flex flex-col items-center gap-2 rounded-xl border border-gray-200 bg-white p-4 hover:border-brand-300 hover:bg-brand-50 transition-colors">
                  <Sparkles className="h-5 w-5 text-brand-700" />
                  <span className="text-xs font-medium text-gray-700">Insights</span>
                </button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <CardTitle>Recent Transactions</CardTitle>
                <Link href="/records" className="text-xs text-brand-600 hover:text-brand-700 font-medium">
                  View all →
                </Link>
              </CardHeader>
              <TransactionTable
                transactions={recentTransactions}
                loading={false}
              />
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
