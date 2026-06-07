"use client";

import { useState, useEffect, useCallback } from "react";
import { RefreshCw, BarChart3 } from "lucide-react";
import { cn, formatNaira } from "@/lib/utils";
import type { Transaction } from "@/types";

type Period = "month" | "quarter" | "year" | "all";

const PERIODS: { value: Period; label: string }[] = [
  { value: "month", label: "This Month" },
  { value: "quarter", label: "This Quarter" },
  { value: "year", label: "This Year" },
  { value: "all", label: "All Time" },
];

function getPeriodBounds(period: Period): { start?: string; end?: string; label: string } {
  if (period === "all") return { label: "All Time" };
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  if (period === "month") {
    return {
      start: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`,
      end: ymd(now),
      label: now.toLocaleString("en-NG", { month: "long", year: "numeric" }),
    };
  }
  if (period === "quarter") {
    const q = Math.floor(now.getMonth() / 3);
    const qStart = new Date(now.getFullYear(), q * 3, 1);
    return { start: ymd(qStart), end: ymd(now), label: `Q${q + 1} ${now.getFullYear()}` };
  }
  return { start: `${now.getFullYear()}-01-01`, end: ymd(now), label: `FY ${now.getFullYear()}` };
}

function catTotal(txns: Transaction[], type: "income" | "expense", category: string) {
  return txns
    .filter((t) => t.type === type && t.category === category)
    .reduce((s, t) => s + t.amount, 0);
}

function LineRow({
  label, amount, bold, indent, colorClass,
}: {
  label: string; amount: number; bold?: boolean; indent?: boolean; colorClass?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between py-2", indent && "pl-5")}>
      <span className={cn("text-sm text-gray-500", bold && "font-semibold text-gray-900")}>
        {label}
      </span>
      <span className={cn("text-sm tabular-nums text-gray-700", bold && "font-semibold text-gray-900", colorClass)}>
        {amount < 0 ? `(${formatNaira(Math.abs(amount))})` : formatNaira(amount)}
      </span>
    </div>
  );
}

function SectionLabel({ title }: { title: string }) {
  return (
    <p className="mt-5 mb-1 text-[10px] font-bold tracking-widest text-gray-400 uppercase">
      {title}
    </p>
  );
}

function Divider() {
  return <div className="border-t border-gray-100 my-1" />;
}

export default function PnLPage() {
  const [period, setPeriod] = useState<Period>("all");
  const [txns, setTxns] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  const bounds = getPeriodBounds(period);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "500" });
      if (bounds.start) params.set("from", bounds.start);
      if (bounds.end) params.set("to", bounds.end);
      const res = await fetch(`/api/transactions?${params}`);
      const data = await res.json();
      setTxns(data.transactions ?? []);
    } finally {
      setLoading(false);
    }
  }, [bounds.start, bounds.end]);

  useEffect(() => {
    load();
  }, [load]);

  // ── Revenue ──────────────────────────────────────────────────────────
  const salesRevenue = catTotal(txns, "income", "sales");
  const otherIncome = txns
    .filter((t) => t.type === "income" && t.category !== "sales")
    .reduce((s, t) => s + t.amount, 0);
  const totalRevenue = salesRevenue + otherIncome;

  // ── Cost of Goods Sold ────────────────────────────────────────────────
  const cogs = catTotal(txns, "expense", "inventory");
  const grossProfit = totalRevenue - cogs;

  // ── Operating Expenses ────────────────────────────────────────────────
  const transport = catTotal(txns, "expense", "transport");
  const rent = catTotal(txns, "expense", "rent");
  const utilities = catTotal(txns, "expense", "utilities");
  const wages = catTotal(txns, "expense", "wages");
  const otherExpenses = catTotal(txns, "expense", "other");
  const totalOpEx = transport + rent + utilities + wages + otherExpenses;

  const netProfit = grossProfit - totalOpEx;
  const totalExpenses = cogs + totalOpEx;
  const profitPositive = netProfit >= 0;
  const isEmpty = !loading && txns.length === 0;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="page-container max-w-2xl space-y-5">

        {/* Period selector */}
        <div className="flex gap-2">
          {PERIODS.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => { setPeriod(value); setLoading(true); }}
              className={cn(
                "flex-1 py-2.5 rounded-xl text-xs font-semibold border transition-colors",
                period === value
                  ? "bg-brand-700 border-brand-700 text-white"
                  : "bg-white border-gray-200 text-gray-500 hover:border-brand-300 hover:text-brand-700"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <p className="text-xs font-semibold text-gray-400 text-center -mt-1">{bounds.label}</p>

        {/* Summary banner */}
        <div
          className={cn(
            "bg-white rounded-2xl border border-gray-100 shadow-sm p-5 border-l-4",
            profitPositive ? "border-l-success-500" : "border-l-danger-500"
          )}
        >
          <div className="flex divide-x divide-gray-100">
            <div className="flex-1 text-center pr-4">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Revenue</p>
              <p className="mt-1.5 text-base font-bold text-gray-900">
                {loading ? <span className="inline-block h-4 w-20 bg-gray-100 rounded animate-pulse" /> : formatNaira(totalRevenue)}
              </p>
            </div>
            <div className="flex-1 text-center px-4">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Expenses</p>
              <p className="mt-1.5 text-base font-bold text-gray-900">
                {loading ? <span className="inline-block h-4 w-20 bg-gray-100 rounded animate-pulse" /> : formatNaira(totalExpenses)}
              </p>
            </div>
            <div className="flex-1 text-center pl-4">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Net Profit</p>
              <p className={cn("mt-1.5 text-base font-extrabold", profitPositive ? "text-success-700" : "text-danger-700")}>
                {loading
                  ? <span className="inline-block h-4 w-20 bg-gray-100 rounded animate-pulse" />
                  : netProfit < 0
                  ? `(${formatNaira(Math.abs(netProfit))})`
                  : formatNaira(netProfit)}
              </p>
            </div>
          </div>
        </div>

        {/* P&L Statement */}
        {isEmpty ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
            <BarChart3 className="h-10 w-10 text-gray-200 mx-auto mb-3" />
            <p className="text-sm font-semibold text-gray-400">No transactions for this period</p>
            <p className="text-xs text-gray-300 mt-1">
              Try "All Time" or add records for this period.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <p className="text-sm font-extrabold text-gray-900 text-center mb-2 tracking-tight">
              Profit &amp; Loss Statement
            </p>
            <p className="text-xs text-gray-400 text-center mb-5">{bounds.label}</p>

            {/* ── Revenue ── */}
            <SectionLabel title="Revenue" />
            <LineRow label="Sales Revenue" amount={salesRevenue} indent />
            {otherIncome > 0 && <LineRow label="Other Income" amount={otherIncome} indent />}
            <Divider />
            <LineRow label="Total Revenue" amount={totalRevenue} bold />

            {/* ── COGS ── */}
            <SectionLabel title="Cost of Goods Sold" />
            <LineRow label="Inventory / Stock Purchases" amount={cogs} indent />
            <Divider />
            <LineRow
              label="Gross Profit"
              amount={grossProfit}
              bold
              colorClass={grossProfit >= 0 ? "text-success-700" : "text-danger-700"}
            />

            {/* ── OpEx ── */}
            <SectionLabel title="Operating Expenses" />
            {transport > 0 && <LineRow label="Transport" amount={transport} indent />}
            {rent > 0 && <LineRow label="Rent" amount={rent} indent />}
            {utilities > 0 && <LineRow label="Utilities" amount={utilities} indent />}
            {wages > 0 && <LineRow label="Salaries & Wages" amount={wages} indent />}
            {otherExpenses > 0 && <LineRow label="Other Expenses" amount={otherExpenses} indent />}
            {totalOpEx === 0 && (
              <LineRow label="No operating expenses recorded" amount={0} indent />
            )}
            <Divider />
            <LineRow label="Total Operating Expenses" amount={totalOpEx} bold />

            {/* ── Net Profit row ── */}
            <div
              className={cn(
                "flex items-center justify-between mt-5 rounded-xl px-4 py-3.5",
                profitPositive ? "bg-success-50" : "bg-danger-50"
              )}
            >
              <span className="text-xs font-extrabold text-gray-800 uppercase tracking-wide">
                Net Profit / Loss
              </span>
              <span className={cn("text-xl font-extrabold tabular-nums", profitPositive ? "text-success-700" : "text-danger-700")}>
                {netProfit < 0 ? `(${formatNaira(Math.abs(netProfit))})` : formatNaira(netProfit)}
              </span>
            </div>
          </div>
        )}

        <div className="flex justify-end pb-2">
          <button
            onClick={load}
            disabled={loading}
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 transition-colors"
          >
            <RefreshCw className={cn("h-3 w-3", loading && "animate-spin")} />
            Refresh
          </button>
        </div>
      </div>
    </div>
  );
}
