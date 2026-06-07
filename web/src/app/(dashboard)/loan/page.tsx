"use client";

import { useState, useEffect } from "react";
import { Banknote, ShieldCheck, FileText, CheckCircle, AlertCircle, Loader } from "lucide-react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import { formatNaira, scoreTierColor, scoreTierLabel } from "@/lib/utils";
import type { User, LoanApplication, ScoreTier } from "@/types";

const MFB_PARTNERS = [
  { name: "LAPO Microfinance Bank", minTier: "YELLOW", maxLoan: 500_000 },
  { name: "ACCION MFB", minTier: "GREEN", maxLoan: 1_000_000 },
  { name: "NPF MFB", minTier: "YELLOW", maxLoan: 750_000 },
  { name: "AB MFB (Nigeria)", minTier: "GREEN", maxLoan: 2_000_000 },
  { name: "Grooming MFB", minTier: "RED", maxLoan: 100_000 },
];

const TIER_ORDER: Record<ScoreTier, number> = { RED: 0, YELLOW: 1, GREEN: 2 };

export default function LoanPage() {
  const supabase = createClient();
  const [profile, setProfile] = useState<User | null>(null);
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [fraudLoading, setFraudLoading] = useState(false);
  const [fraudResult, setFraudResult] = useState<{ flag_count: number; integrity_score: number } | null>(null);

  const [form, setForm] = useState({
    amount_requested: "",
    purpose: "",
    repayment_period_months: "6",
    mfb_name: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const [{ data: p }, { data: apps }] = await Promise.all([
        supabase.from("users").select("*").eq("id", user.id).single(),
        supabase
          .from("loan_applications")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
      ]);

      setProfile(p as User);
      setApplications((apps as LoanApplication[]) ?? []);
      setLoading(false);
    }
    load();
  }, [supabase]);

  async function runFraudCheck() {
    setFraudLoading(true);
    const res = await fetch("/api/fraud", { method: "POST" });
    const data = await res.json();
    if (res.ok) setFraudResult(data);
    setFraudLoading(false);
  }

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSubmitting(true);
    setSubmitError(null);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: { count } } = await supabase
      .from("transactions")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "active");

    const { error } = await supabase.from("loan_applications").insert({
      user_id: user.id,
      amount_requested: parseFloat(form.amount_requested),
      purpose: form.purpose,
      repayment_period_months: parseInt(form.repayment_period_months),
      mfb_name: form.mfb_name || null,
      obsidian_score_at_submission: profile.obsidian_score,
      score_tier_at_submission: profile.score_tier,
      supporting_records_count: count ?? 0,
      status: "submitted",
    });

    if (error) {
      setSubmitError(error.message);
    } else {
      setSubmitted(true);
    }
    setSubmitting(false);
  }

  const tier = (profile?.score_tier ?? "RED") as ScoreTier;
  const tierColors = scoreTierColor(tier);
  const eligibleMFBs = MFB_PARTNERS.filter(
    (m) => TIER_ORDER[tier] >= TIER_ORDER[m.minTier as ScoreTier]
  );

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader className="h-5 w-5 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="page-container space-y-6 max-w-4xl">
        {/* Score eligibility banner */}
        <div className={`rounded-2xl border p-5 flex items-start gap-4 ${tierColors.bg} ${tierColors.border}`}>
          <ShieldCheck className={`h-6 w-6 shrink-0 mt-0.5 ${tierColors.text}`} />
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <p className={`font-semibold ${tierColors.text}`}>
                Your EverScore: {profile?.obsidian_score != null ? `${Math.round(profile.obsidian_score * 100)}/100` : "Not scored yet"}
              </p>
              <Badge
                variant={tier === "GREEN" ? "success" : tier === "YELLOW" ? "warning" : "danger"}
              >
                {scoreTierLabel(tier)}
              </Badge>
            </div>
            <p className={`text-sm ${tierColors.text} opacity-80`}>
              {tier === "GREEN" && "You qualify for premium loan products at partner MFBs."}
              {tier === "YELLOW" && "You qualify for standard loan products. Keep adding records to improve."}
              {tier === "RED" && "Score at least 30 days of records to unlock loan applications."}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Fraud check */}
          <Card>
            <CardHeader>
              <CardTitle>Record Integrity Check</CardTitle>
            </CardHeader>
            <p className="text-sm text-gray-500 mb-4">
              Run this before applying — MFBs see your fraud score.
            </p>
            {fraudResult ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  {fraudResult.flag_count === 0 ? (
                    <CheckCircle className="h-5 w-5 text-success-600" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-warning-600" />
                  )}
                  <p className="text-sm font-medium text-gray-900">
                    {fraudResult.flag_count === 0
                      ? "Records passed all checks"
                      : `${fraudResult.flag_count} flag${fraudResult.flag_count !== 1 ? "s" : ""} detected`}
                  </p>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-500">Integrity Score</span>
                    <span className="font-medium">{Math.round(fraudResult.integrity_score * 100)}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full">
                    <div
                      className={`h-full rounded-full ${fraudResult.integrity_score > 0.8 ? "bg-success-500" : fraudResult.integrity_score > 0.5 ? "bg-warning-500" : "bg-danger-500"}`}
                      style={{ width: `${Math.round(fraudResult.integrity_score * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <Button
                variant="outline"
                onClick={runFraudCheck}
                loading={fraudLoading}
              >
                <ShieldCheck className="h-4 w-4" />
                Run integrity check
              </Button>
            )}
          </Card>

          {/* Partner MFBs */}
          <Card>
            <CardHeader>
              <CardTitle>Partner MFBs you qualify for</CardTitle>
            </CardHeader>
            {eligibleMFBs.length === 0 ? (
              <p className="text-sm text-gray-400">Improve your score to unlock MFB partners.</p>
            ) : (
              <ul className="space-y-2">
                {eligibleMFBs.map((mfb) => (
                  <li key={mfb.name} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-lg bg-gray-100 flex items-center justify-center">
                        <Banknote className="h-3.5 w-3.5 text-gray-500" />
                      </div>
                      <span className="text-sm font-medium text-gray-800">{mfb.name}</span>
                    </div>
                    <span className="text-xs text-gray-500">up to {formatNaira(mfb.maxLoan)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* Application form */}
        <Card>
          <CardHeader>
            <CardTitle>
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                New Loan Application
              </div>
            </CardTitle>
          </CardHeader>

          {submitted ? (
            <div className="py-8 flex flex-col items-center gap-3 text-center">
              <CheckCircle className="h-10 w-10 text-success-600" />
              <p className="font-semibold text-gray-900">Application submitted</p>
              <p className="text-sm text-gray-500 max-w-sm">
                Your verified records and Obsidian Score have been packaged and
                sent to your chosen MFB. You'll hear back within 3–5 business
                days.
              </p>
            </div>
          ) : (
            <form onSubmit={handleApply} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Loan amount (₦)"
                  type="number"
                  placeholder="e.g. 200000"
                  value={form.amount_requested}
                  onChange={(e) => setForm((f) => ({ ...f, amount_requested: e.target.value }))}
                  required
                  min={1000}
                />
                <Select
                  label="Repayment period"
                  value={form.repayment_period_months}
                  onChange={(e) => setForm((f) => ({ ...f, repayment_period_months: e.target.value }))}
                >
                  <option value="3">3 months</option>
                  <option value="6">6 months</option>
                  <option value="12">12 months</option>
                  <option value="18">18 months</option>
                  <option value="24">24 months</option>
                </Select>
              </div>

              <Select
                label="Preferred MFB (optional)"
                value={form.mfb_name}
                onChange={(e) => setForm((f) => ({ ...f, mfb_name: e.target.value }))}
              >
                <option value="">Any eligible MFB</option>
                {eligibleMFBs.map((m) => (
                  <option key={m.name} value={m.name}>{m.name}</option>
                ))}
              </Select>

              <Textarea
                label="Purpose of loan"
                placeholder="e.g. Purchase additional stock before festive season"
                value={form.purpose}
                onChange={(e) => setForm((f) => ({ ...f, purpose: e.target.value }))}
                required
              />

              {submitError && (
                <p className="text-sm text-danger-600 bg-danger-50 rounded-lg px-3 py-2">
                  {submitError}
                </p>
              )}

              <div className="flex justify-end">
                <Button
                  type="submit"
                  loading={submitting}
                  disabled={tier === "RED"}
                >
                  Submit application
                </Button>
              </div>
            </form>
          )}
        </Card>

        {/* Past applications */}
        {applications.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Past Applications</CardTitle>
            </CardHeader>
            <div className="divide-y divide-gray-50">
              {applications.map((app) => (
                <div key={app.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {formatNaira(app.amount_requested)}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">{app.purpose}</p>
                  </div>
                  <Badge
                    variant={
                      app.status === "approved"
                        ? "success"
                        : app.status === "rejected"
                        ? "danger"
                        : "warning"
                    }
                  >
                    {app.status}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
