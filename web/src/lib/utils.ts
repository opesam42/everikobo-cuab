import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ScoreTier } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNaira(amount: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(dateStr));
}

export function formatDateShort(dateStr: string): string {
  return new Intl.DateTimeFormat("en-NG", {
    day: "2-digit",
    month: "short",
  }).format(new Date(dateStr));
}

export function scoreTierColor(tier: ScoreTier): {
  bg: string;
  text: string;
  border: string;
  dot: string;
} {
  switch (tier) {
    case "GREEN":
      return {
        bg: "bg-success-50",
        text: "text-success-700",
        border: "border-success-500",
        dot: "bg-success-500",
      };
    case "YELLOW":
      return {
        bg: "bg-warning-50",
        text: "text-warning-700",
        border: "border-warning-500",
        dot: "bg-warning-500",
      };
    case "RED":
      return {
        bg: "bg-danger-50",
        text: "text-danger-700",
        border: "border-danger-500",
        dot: "bg-danger-500",
      };
  }
}

export function scoreTierLabel(tier: ScoreTier): string {
  switch (tier) {
    case "GREEN":
      return "Loan Ready";
    case "YELLOW":
      return "Building Credit";
    case "RED":
      return "Needs Work";
  }
}

export function categoryLabel(category: string): string {
  const labels: Record<string, string> = {
    sales: "Sales",
    inventory: "Inventory",
    transport: "Transport",
    rent: "Rent",
    utilities: "Utilities",
    wages: "Wages",
    other: "Other",
  };
  return labels[category] ?? category;
}

export function tradeTypeOptions(): Array<{ value: string; label: string }> {
  return [
    { value: "food_vendor", label: "Food / Catering" },
    { value: "clothing", label: "Clothing / Textiles" },
    { value: "electronics", label: "Electronics" },
    { value: "agriculture", label: "Agriculture / Produce" },
    { value: "beauty", label: "Beauty / Salon" },
    { value: "transport", label: "Transport / Logistics" },
    { value: "construction", label: "Construction / Artisan" },
    { value: "printing", label: "Printing / Publishing" },
    { value: "general_trade", label: "General Trade" },
    { value: "other", label: "Other" },
  ];
}

export function groupTransactionsByDate(
  transactions: Array<{ date: string; amount: number; type: string }>
): { date: string; income: number; expenses: number }[] {
  const grouped: Record<string, { income: number; expenses: number }> = {};

  for (const t of transactions) {
    if (!grouped[t.date]) grouped[t.date] = { income: 0, expenses: 0 };
    if (t.type === "income") grouped[t.date].income += t.amount;
    else grouped[t.date].expenses += t.amount;
  }

  return Object.entries(grouped)
    .map(([date, vals]) => ({ date, ...vals }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function computeConsistencyRatio(dailyRevenues: number[]): number {
  if (dailyRevenues.length < 2) return 0;
  const daysWithRevenue = dailyRevenues.filter((r) => r > 0).length;
  return daysWithRevenue / dailyRevenues.length;
}
