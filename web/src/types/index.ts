export type TransactionType = "income" | "expense";
export type TransactionSource = "manual" | "scan" | "bank_import";
export type TransactionStatus = "active" | "flagged" | "deleted";
export type ScoreTier = "GREEN" | "YELLOW" | "RED";
export type ScanStatus = "pending" | "processed" | "confirmed" | "failed";
export type LoanStatus = "draft" | "submitted" | "under_review" | "approved" | "rejected";

export type TransactionCategory =
  | "sales"
  | "inventory"
  | "transport"
  | "rent"
  | "utilities"
  | "wages"
  | "other";

export interface User {
  id: string;
  full_name: string | null;
  phone: string | null;
  business_name: string | null;
  trade_type: string | null;
  location: string | null;
  years_in_business: number | null;
  monthly_revenue_estimate: number | null;
  obsidian_score: number | null;
  score_tier: ScoreTier;
  onboarding_complete: boolean;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  date: string;
  type: TransactionType;
  category: TransactionCategory;
  description: string | null;
  amount: number;
  source: TransactionSource;
  scan_id: string | null;
  status: TransactionStatus;
  created_at: string;
}

export interface NotebookScan {
  id: string;
  user_id: string;
  storage_path: string;
  ai_output: ScanAIOutput | null;
  transactions_extracted: number;
  confidence_score: number | null;
  status: ScanStatus;
  created_at: string;
}

export interface ScanAIOutput {
  transactions: ExtractedTransaction[];
  confidence: number;
  notes: string;
}

export interface ExtractedTransaction {
  date: string;
  type: TransactionType;
  description: string;
  amount: number;
  category: TransactionCategory;
}

export interface FraudCheck {
  id: number;
  trader_id: string;
  penalty_multiplier: number;
  expense_anomaly: boolean;
  expense_flag: "ok" | "revenue_inflation" | "expense_inflation";
  integrity_score: number;
  flag_count: number;
  fraud_flags: FraudFlag[];
  checked_at: string;
}

export interface FraudFlag {
  type: string;
  severity: "HIGH" | "MEDIUM" | "LOW";
  message: string;
}

export interface LoanApplication {
  id: string;
  user_id: string;
  amount_requested: number;
  purpose: string | null;
  repayment_period_months: number | null;
  status: LoanStatus;
  obsidian_score_at_submission: number | null;
  score_tier_at_submission: ScoreTier | null;
  supporting_records_count: number;
  mfb_name: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// ML service types (mirrors ml/models.py)
export interface ScoreRequest {
  trader_id: string;
  daily_revenues: number[];
  total_revenue: number;
  total_cogs: number;
  total_expenses: number;
  consistency_ratio: number;
  days_tracked: number;
}

export interface ScoreResponse {
  trader_id: string;
  everiscore: number | null;
  tier: ScoreTier;
  tax_status: "NANO_EXEMPT" | "TAXABLE_1PCT";
  annualised_turnover: number | null;
  eligible: boolean;
  ineligible_reason: string | null;
  signals: {
    volatility_score: number;
    trend_score: number;
    consistency_score: number;
    gross_margin_score: number;
  };
}

export interface FraudCheckRequest {
  trader_id: string;
  daily_revenues: number[];
  total_revenue: number;
  total_expenses: number;
  trader_category: string;
  upload_history: Array<{ transaction_date: string; uploaded_at: string }>;
  notebook_revenue_daily_avg: number;
  digital_payment_sources: Array<{
    provider: string;
    daily_avg: number;
  }>;
}

export interface FraudCheckResponse {
  trader_id: string;
  fraud_flags: FraudFlag[];
  expense_anomaly: boolean;
  expense_flag: "ok" | "revenue_inflation" | "expense_inflation";
  flag_count: number;
  integrity_score: number;
  penalty_multiplier: number;
}

// Dashboard stats
export interface DashboardStats {
  totalIncome: number;
  totalExpenses: number;
  netProfit: number;
  grossMargin: number;
  transactionCount: number;
  daysTracked: number;
}

// Chat message for insights page
export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}
