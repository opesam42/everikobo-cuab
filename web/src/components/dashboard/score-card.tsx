"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn, scoreTierColor, scoreTierLabel } from "@/lib/utils";
import { ShieldCheck, RefreshCw } from "lucide-react";
import type { ScoreTier, ScoreResponse } from "@/types";

interface ScoreCardProps {
  score: number | null;
  tier: ScoreTier;
  transactionCount: number;
}

export function ScoreCard({ score, tier, transactionCount }: ScoreCardProps) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScoreResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const colors = scoreTierColor(tier);
  const label = scoreTierLabel(tier);
  const displayScore = result?.everiscore ?? score;
  const displayTier = result?.tier ?? tier;
  const displayColors = scoreTierColor(displayTier);
  const displayLabel = scoreTierLabel(displayTier);

  async function handleRefresh() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/score", { method: "POST" });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Failed to compute score");
        return;
      }
      const data: ScoreResponse = await res.json();
      setResult(data);
    } catch {
      setError("Could not connect to scoring service");
    } finally {
      setLoading(false);
    }
  }

  const pct = displayScore != null ? Math.round(displayScore * 100) : null;

  return (
    <Card>
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className={cn("h-8 w-8 rounded-xl flex items-center justify-center", displayColors.bg)}>
            <ShieldCheck className={cn("h-4 w-4", displayColors.text)} />
          </div>
          <h3 className="text-base font-semibold text-gray-900">EveriScore</h3>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleRefresh}
          loading={loading}
          disabled={transactionCount < 30}
          title={transactionCount < 30 ? "Need at least 30 days of records" : "Refresh score"}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Recalculate
        </Button>
      </div>

      <div className="flex items-center gap-4">
        {/* Circular indicator */}
        <div className="relative h-20 w-20 shrink-0">
          <svg viewBox="0 0 36 36" className="h-20 w-20 -rotate-90">
            <circle
              cx="18" cy="18" r="15.9"
              fill="none" stroke="#e5e7eb" strokeWidth="3"
            />
            <circle
              cx="18" cy="18" r="15.9"
              fill="none"
              stroke={displayTier === "GREEN" ? "#059669" : displayTier === "YELLOW" ? "#d97706" : "#dc2626"}
              strokeWidth="3"
              strokeDasharray={`${pct ?? 0} 100`}
              strokeLinecap="round"
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-gray-900">
            {pct != null ? `${pct}` : "—"}
          </span>
        </div>

        <div>
          <Badge
            variant={displayTier === "GREEN" ? "success" : displayTier === "YELLOW" ? "warning" : "danger"}
            className="mb-2"
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", displayColors.dot)} />
            {displayLabel}
          </Badge>
          <p className="text-xs text-gray-500 leading-relaxed">
            {displayTier === "GREEN" && "Your records are strong. You qualify for MFB loans."}
            {displayTier === "YELLOW" && "Keep adding records consistently to improve your score."}
            {displayTier === "RED" && "Add at least 30 days of verified records to qualify."}
          </p>
          {transactionCount < 30 && (
            <p className="mt-1 text-xs text-warning-600">
              {30 - transactionCount} more days needed to unlock scoring
            </p>
          )}
        </div>
      </div>

      {result?.signals && (
        <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-2 gap-3">
          {[
            { label: "Consistency", val: result.signals.consistency_score },
            { label: "Trend", val: result.signals.trend_score },
            { label: "Stability", val: result.signals.volatility_score },
            { label: "Margin", val: result.signals.gross_margin_score },
          ].map(({ label: l, val }) => (
            <div key={l}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-gray-500">{l}</span>
                <span className="font-medium text-gray-700">{Math.round(val * 100)}%</span>
              </div>
              <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand-600 rounded-full transition-all"
                  style={{ width: `${Math.round(val * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {error && (
        <p className="mt-3 text-xs text-danger-600 bg-danger-50 rounded-lg px-3 py-2">{error}</p>
      )}
    </Card>
  );
}
