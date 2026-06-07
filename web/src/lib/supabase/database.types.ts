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
        Insert: {
          id: string;
          full_name?: string | null;
          phone?: string | null;
          business_name?: string | null;
          trade_type?: string | null;
          location?: string | null;
          years_in_business?: number | null;
          monthly_revenue_estimate?: number | null;
          obsidian_score?: number | null;
          score_tier?: "GREEN" | "YELLOW" | "RED";
          onboarding_complete?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          phone?: string | null;
          business_name?: string | null;
          trade_type?: string | null;
          location?: string | null;
          years_in_business?: number | null;
          monthly_revenue_estimate?: number | null;
          obsidian_score?: number | null;
          score_tier?: "GREEN" | "YELLOW" | "RED";
          onboarding_complete?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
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
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          type: "income" | "expense";
          category: string;
          description?: string | null;
          amount: number;
          source?: "manual" | "scan" | "bank_import";
          scan_id?: string | null;
          status?: "active" | "flagged" | "deleted";
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          date?: string;
          type?: "income" | "expense";
          category?: string;
          description?: string | null;
          amount?: number;
          source?: "manual" | "scan" | "bank_import";
          scan_id?: string | null;
          status?: "active" | "flagged" | "deleted";
          created_at?: string;
        };
        Relationships: [];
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
        Insert: {
          id?: string;
          user_id: string;
          storage_path: string;
          ai_output?: Record<string, unknown> | null;
          transactions_extracted?: number;
          confidence_score?: number | null;
          status?: "pending" | "processed" | "confirmed" | "failed";
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          storage_path?: string;
          ai_output?: Record<string, unknown> | null;
          transactions_extracted?: number;
          confidence_score?: number | null;
          status?: "pending" | "processed" | "confirmed" | "failed";
          created_at?: string;
        };
        Relationships: [];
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
        Insert: {
          id?: number;
          trader_id: string;
          penalty_multiplier: number;
          expense_anomaly: boolean;
          expense_flag: "ok" | "revenue_inflation" | "expense_inflation";
          integrity_score: number;
          flag_count: number;
          fraud_flags: unknown[];
          checked_at?: string;
        };
        Update: {
          id?: number;
          trader_id?: string;
          penalty_multiplier?: number;
          expense_anomaly?: boolean;
          expense_flag?: "ok" | "revenue_inflation" | "expense_inflation";
          integrity_score?: number;
          flag_count?: number;
          fraud_flags?: unknown[];
          checked_at?: string;
        };
        Relationships: [];
      };
      baselines: {
        Row: {
          category: string;
          mean: number;
          variance: number;
          count: number;
          saved_at: string;
        };
        Insert: {
          category: string;
          mean: number;
          variance: number;
          count: number;
          saved_at?: string;
        };
        Update: {
          category?: string;
          mean?: number;
          variance?: number;
          count?: number;
          saved_at?: string;
        };
        Relationships: [];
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
        Insert: {
          id?: string;
          user_id: string;
          amount_requested: number;
          purpose?: string | null;
          repayment_period_months?: number | null;
          status?: "draft" | "submitted" | "under_review" | "approved" | "rejected";
          obsidian_score_at_submission?: number | null;
          score_tier_at_submission?: "GREEN" | "YELLOW" | "RED" | null;
          supporting_records_count?: number;
          mfb_name?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          amount_requested?: number;
          purpose?: string | null;
          repayment_period_months?: number | null;
          status?: "draft" | "submitted" | "under_review" | "approved" | "rejected";
          obsidian_score_at_submission?: number | null;
          score_tier_at_submission?: "GREEN" | "YELLOW" | "RED" | null;
          supporting_records_count?: number;
          mfb_name?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
