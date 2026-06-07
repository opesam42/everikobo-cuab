// Auto-generate with: npx supabase gen types typescript --project-id your-id > src/lib/supabase/database.types.ts
// This is a hand-written approximation until you set up the CLI

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          full_name: string | null;
          phone: string | null;
          business_name: string | null;
          trade_type: string | null;
          location: string | null;
          years_in_business: number | null;
          monthly_revenue_estimate: number | null;
          obsidian_score: number | null;
          score_tier: "GREEN" | "YELLOW" | "RED";
          onboarding_complete: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<
          Database["public"]["Tables"]["users"]["Row"],
          "created_at" | "updated_at"
        > & { created_at?: string; updated_at?: string };
        Update: Partial<Database["public"]["Tables"]["users"]["Insert"]>;
      };
      transactions: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          type: "income" | "expense";
          category: string;
          description: string | null;
          amount: number;
          source: "manual" | "scan" | "bank_import";
          scan_id: string | null;
          status: "active" | "flagged" | "deleted";
          created_at: string;
        };
        Insert: Omit<
          Database["public"]["Tables"]["transactions"]["Row"],
          "id" | "created_at"
        > & { id?: string; created_at?: string };
        Update: Partial<Database["public"]["Tables"]["transactions"]["Insert"]>;
      };
      notebook_scans: {
        Row: {
          id: string;
          user_id: string;
          storage_path: string;
          ai_output: Record<string, unknown> | null;
          transactions_extracted: number;
          confidence_score: number | null;
          status: "pending" | "processed" | "confirmed" | "failed";
          created_at: string;
        };
        Insert: Omit<
          Database["public"]["Tables"]["notebook_scans"]["Row"],
          "id" | "created_at"
        > & { id?: string; created_at?: string };
        Update: Partial<
          Database["public"]["Tables"]["notebook_scans"]["Insert"]
        >;
      };
      fraud_checks: {
        Row: {
          id: number;
          trader_id: string;
          penalty_multiplier: number;
          expense_anomaly: boolean;
          expense_flag: "ok" | "revenue_inflation" | "expense_inflation";
          integrity_score: number;
          flag_count: number;
          fraud_flags: unknown[];
          checked_at: string;
        };
        Insert: Omit<
          Database["public"]["Tables"]["fraud_checks"]["Row"],
          "id" | "checked_at"
        > & { id?: number; checked_at?: string };
        Update: Partial<Database["public"]["Tables"]["fraud_checks"]["Insert"]>;
      };
      baselines: {
        Row: {
          category: string;
          mean: number;
          variance: number;
          count: number;
          saved_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["baselines"]["Row"], "saved_at"> & {
          saved_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["baselines"]["Insert"]>;
      };
      loan_applications: {
        Row: {
          id: string;
          user_id: string;
          amount_requested: number;
          purpose: string | null;
          repayment_period_months: number | null;
          status: "draft" | "submitted" | "under_review" | "approved" | "rejected";
          obsidian_score_at_submission: number | null;
          score_tier_at_submission: "GREEN" | "YELLOW" | "RED" | null;
          supporting_records_count: number;
          mfb_name: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<
          Database["public"]["Tables"]["loan_applications"]["Row"],
          "id" | "created_at" | "updated_at"
        > & { id?: string; created_at?: string; updated_at?: string };
        Update: Partial<
          Database["public"]["Tables"]["loan_applications"]["Insert"]
        >;
      };
    };
  };
};
