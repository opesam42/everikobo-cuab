"use client";

import { useState } from "react";
import { Trash2, ArrowUpRight, ArrowDownRight, Filter } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SkeletonRow } from "@/components/ui/skeleton";
import { cn, formatNaira, formatDate, categoryLabel } from "@/lib/utils";
import type { Transaction } from "@/types";

interface TransactionTableProps {
  transactions: Transaction[];
  loading?: boolean;
  onDelete?: (id: string) => void;
}

const SOURCE_LABELS: Record<Transaction["source"], string> = {
  manual: "Manual",
  scan: "Scanned",
  bank_import: "Bank",
};

export function TransactionTable({
  transactions,
  loading,
  onDelete,
}: TransactionTableProps) {
  const [filter, setFilter] = useState<"all" | "income" | "expense">("all");
  const [deleting, setDeleting] = useState<string | null>(null);

  const visible = filter === "all"
    ? transactions
    : transactions.filter((t) => t.type === filter);

  async function handleDelete(id: string) {
    if (!onDelete) return;
    setDeleting(id);
    try {
      const res = await fetch(`/api/transactions?id=${id}`, { method: "DELETE" });
      if (res.ok) onDelete(id);
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div>
      {/* Filter tabs */}
      <div className="flex items-center gap-1 mb-4">
        <Filter className="h-3.5 w-3.5 text-gray-400 mr-1" />
        {(["all", "income", "expense"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "px-3 py-1 rounded-lg text-xs font-medium transition-colors capitalize",
              filter === f
                ? "bg-brand-50 text-brand-700"
                : "text-gray-500 hover:bg-gray-100"
            )}
          >
            {f}
          </button>
        ))}
        <span className="ml-auto text-xs text-gray-400">
          {visible.length} record{visible.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Table */}
      {loading ? (
        <div className="divide-y divide-gray-50">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonRow key={i} />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="py-12 text-center text-sm text-gray-400">
          No {filter === "all" ? "" : filter} transactions yet.
        </div>
      ) : (
        <div className="divide-y divide-gray-50">
          {visible.map((t) => (
            <div
              key={t.id}
              className={cn(
                "flex items-center gap-3 py-3 px-1 group",
                t.status === "flagged" && "bg-warning-50 rounded-lg px-3"
              )}
            >
              {/* Icon */}
              <div
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                  t.type === "income" ? "bg-success-50" : "bg-danger-50"
                )}
              >
                {t.type === "income" ? (
                  <ArrowUpRight className="h-4 w-4 text-success-600" />
                ) : (
                  <ArrowDownRight className="h-4 w-4 text-danger-600" />
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {t.description ?? categoryLabel(t.category)}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-xs text-gray-400">{formatDate(t.date)}</span>
                  <span className="text-gray-200">·</span>
                  <Badge variant={t.source === "scan" ? "info" : "default"} className="text-[10px]">
                    {SOURCE_LABELS[t.source]}
                  </Badge>
                  {t.status === "flagged" && (
                    <Badge variant="warning" className="text-[10px]">Flagged</Badge>
                  )}
                </div>
              </div>

              {/* Amount */}
              <div className="text-right shrink-0">
                <p
                  className={cn(
                    "text-sm font-semibold",
                    t.type === "income" ? "text-success-700" : "text-danger-700"
                  )}
                >
                  {t.type === "income" ? "+" : "-"}
                  {formatNaira(t.amount)}
                </p>
                <p className="text-[10px] text-gray-400 capitalize mt-0.5">
                  {categoryLabel(t.category)}
                </p>
              </div>

              {/* Delete (visible on hover) */}
              {onDelete && (
                <button
                  onClick={() => handleDelete(t.id)}
                  disabled={deleting === t.id}
                  className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-gray-400 hover:text-danger-600 hover:bg-danger-50 transition-all ml-1"
                  aria-label="Delete transaction"
                >
                  {deleting === t.id ? (
                    <div className="h-3.5 w-3.5 border border-current border-t-transparent animate-spin rounded-full" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
