"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, RefreshCw, TrendingUp, TrendingDown, DollarSign, FileText } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatsCard } from "@/components/dashboard/stats-card";
import { TransactionTable } from "@/components/transactions/transaction-table";
import { AddTransactionModal } from "@/components/transactions/add-transaction-modal";
import { formatNaira } from "@/lib/utils";
import type { Transaction } from "@/types";

export default function RecordsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [total, setTotal] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/transactions?limit=200");
      const data = await res.json();
      setTransactions(data.transactions ?? []);
      setTotal(data.total ?? 0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function handleDelete(id: string) {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    setTotal((n) => n - 1);
  }

  function handleSaved(newTxs: Transaction[]) {
    setTransactions((prev) => [...newTxs, ...prev]);
    setTotal((n) => n + newTxs.length);
  }

  const totalIncome = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalExpenses = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const netProfit = totalIncome - totalExpenses;
  const grossMargin = totalIncome > 0 ? ((netProfit / totalIncome) * 100).toFixed(1) : "0";

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="page-container space-y-6">
        {/* Summary row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            title="Total Income"
            value={formatNaira(totalIncome)}
            subtitle={`${transactions.filter((t) => t.type === "income").length} entries`}
            icon={TrendingUp}
            iconColor="text-success-700"
            iconBg="bg-success-50"
          />
          <StatsCard
            title="Total Expenses"
            value={formatNaira(totalExpenses)}
            subtitle={`${transactions.filter((t) => t.type === "expense").length} entries`}
            icon={TrendingDown}
            iconColor="text-danger-700"
            iconBg="bg-danger-50"
          />
          <StatsCard
            title={netProfit >= 0 ? "Net Profit" : "Net Loss"}
            value={formatNaira(Math.abs(netProfit))}
            subtitle={`${grossMargin}% margin`}
            icon={DollarSign}
            iconColor={netProfit >= 0 ? "text-success-700" : "text-danger-700"}
            iconBg={netProfit >= 0 ? "bg-success-50" : "bg-danger-50"}
          />
          <StatsCard
            title="Total Records"
            value={total.toString()}
            subtitle="all time"
            icon={FileText}
          />
        </div>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-gray-900">All Transactions</h2>
              <p className="text-xs text-gray-400 mt-0.5">{total} record{total !== 1 ? "s" : ""} total</p>
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={load} disabled={loading}>
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              </Button>
              <Button size="sm" onClick={() => setModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </div>
          </div>

          <TransactionTable
            transactions={transactions}
            loading={loading}
            onDelete={handleDelete}
          />
        </Card>
      </div>

      <AddTransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
      />
    </div>
  );
}
