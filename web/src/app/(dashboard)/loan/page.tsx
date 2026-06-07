"use client";

import { useState, useEffect } from "react";
import {
  ShieldCheck,
  FileText,
  CheckCircle,
  AlertCircle,
  Loader,
  Printer,
  MapPin,
  Send,
  Lock,
} from "lucide-react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import { formatNaira, scoreTierColor, scoreTierLabel } from "@/lib/utils";
import type { User, ScoreTier } from "@/types";

// MFBs that accept direct applications through Everikobo
const PARTNER_MFBS = [
  { name: "LAPO Microfinance Bank", maxLoan: 500_000 },
  { name: "ACCION MFB", maxLoan: 1_000_000 },
  { name: "NPF MFB", maxLoan: 750_000 },
];

// Full reference directory
const MFB_DIRECTORY = [
  { name: "Grooming MFB", typicalTier: "RED" as ScoreTier, maxLoan: 100_000, description: "Entry-level loans for new borrowers" },
  { name: "LAPO Microfinance Bank", typicalTier: "YELLOW" as ScoreTier, maxLoan: 500_000, description: "Focuses on market traders and artisans" },
  { name: "NPF MFB", typicalTier: "YELLOW" as ScoreTier, maxLoan: 750_000, description: "Consistent records accepted" },
  { name: "ACCION MFB", typicalTier: "GREEN" as ScoreTier, maxLoan: 1_000_000, description: "Small business working capital" },
  { name: "AB MFB (Nigeria)", typicalTier: "GREEN" as ScoreTier, maxLoan: 2_000_000, description: "Larger loans for established businesses" },
];

const TIER_BADGE: Record<ScoreTier, "success" | "warning" | "danger"> = {
  GREEN: "success",
  YELLOW: "warning",
  RED: "danger",
};

function esc(s: string | null | undefined): string {
  return (s ?? "—").replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c] ?? c));
}

export default function LoanPage() {
  const supabase = createClient();
  const [profile, setProfile] = useState<User | null>(null);
  const [stats, setStats] = useState<{ totalIncome: number; totalExpenses: number; daysTracked: number; count: number } | null>(null);
  const [loading, setLoading] = useState(true);

  // Integrity check
  const [fraudLoading, setFraudLoading] = useState(false);
  const [fraudResult, setFraudResult] = useState<{ flag_count: number; integrity_score: number } | null>(null);

  // Path 1 — Direct application through Everikobo
  const [applyForm, setApplyForm] = useState({ amount: "", purpose: "", period: "6", mfb: "LAPO Microfinance Bank" });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{ mfb: string; ref: string } | null>(null);

  // Path 2 — Generate Loan Pack
  const [packForm, setPackForm] = useState({ amount: "", purpose: "", period: "6" });
  const [generated, setGenerated] = useState(false);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const [{ data: p }, { data: txns }] = await Promise.all([
        supabase.from("users").select("*").eq("id", user.id).single(),
        supabase.from("transactions").select("type, amount, date").eq("user_id", user.id).eq("status", "active"),
      ]);

      setProfile(p as User);

      if (txns?.length) {
        const totalIncome = txns.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
        const totalExpenses = txns.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
        const dates = txns.map((t) => t.date).sort();
        const daysTracked =
          dates.length > 1
            ? Math.round((new Date(dates[dates.length - 1]).getTime() - new Date(dates[0]).getTime()) / 86_400_000)
            : 1;
        setStats({ totalIncome, totalExpenses, daysTracked, count: txns.length });
      }

      setLoading(false);
    }
    load();
  }, [supabase]);

  const tier = (profile?.score_tier ?? "RED") as ScoreTier;
  const tierColors = scoreTierColor(tier);
  const isGreen = tier === "GREEN";

  async function runFraudCheck() {
    setFraudLoading(true);
    const res = await fetch("/api/fraud", { method: "POST" });
    const data = await res.json();
    if (res.ok) setFraudResult(data);
    setFraudLoading(false);
  }

  async function handleDirectApply(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || !isGreen) return;
    setSubmitting(true);
    setSubmitError(null);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const ref = `EVR-${Date.now().toString(36).toUpperCase()}`;

    const { error } = await supabase.from("loan_applications").insert({
      user_id: user.id,
      amount_requested: parseFloat(applyForm.amount),
      purpose: applyForm.purpose || null,
      repayment_period_months: parseInt(applyForm.period),
      mfb_name: applyForm.mfb,
      obsidian_score_at_submission: profile.obsidian_score,
      score_tier_at_submission: profile.score_tier,
      supporting_records_count: stats?.count ?? 0,
      status: "submitted",
      notes: ref,
    });

    if (error) {
      setSubmitError(error.message);
    } else {
      setSubmitted({ mfb: applyForm.mfb, ref });
    }
    setSubmitting(false);
  }

  function generateReport() {
    if (!profile) return;

    const reportWindow = window.open("", "_blank");
    if (!reportWindow) return;

    const score = profile.obsidian_score != null ? Math.round(profile.obsidian_score * 100) : null;
    const date = new Date().toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" });
    const ref = `EVR-${Date.now().toString(36).toUpperCase()}`;
    const tierLabel = scoreTierLabel(tier);
    const tierColor = tier === "GREEN" ? "#16a34a" : tier === "YELLOW" ? "#d97706" : "#dc2626";
    const tierDesc =
      tier === "GREEN"
        ? "Excellent financial records. Eligible for most MFB loan products."
        : tier === "YELLOW"
        ? "Good records. Eligible for standard loan products."
        : "Building financial history. Continue adding records to improve score.";

    reportWindow.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <title>Everikobo Loan Readiness Report</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; max-width: 760px; margin: 40px auto; padding: 32px; color: #111827; font-size: 14px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #1d4ed8; padding-bottom: 20px; margin-bottom: 28px; }
    .logo { font-size: 22px; font-weight: 800; color: #1d4ed8; letter-spacing: -0.5px; }
    .report-meta { text-align: right; color: #6b7280; font-size: 12px; line-height: 1.7; }
    .section { margin-bottom: 24px; }
    .section-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #9ca3af; margin-bottom: 10px; padding-bottom: 6px; border-bottom: 1px solid #e5e7eb; }
    .row { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #f9fafb; }
    .label { color: #6b7280; }
    .value { font-weight: 600; color: #111827; }
    .score-box { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 16px; }
    .score-big { font-size: 36px; font-weight: 800; color: #1d4ed8; line-height: 1; }
    .tier-label { font-weight: 700; margin-top: 4px; color: ${tierColor}; }
    .tier-desc { color: #374151; font-size: 13px; margin-top: 8px; }
    .integrity-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; }
    .disclaimer { background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px; padding: 14px; font-size: 12px; color: #78350f; margin-top: 28px; }
    .footer { margin-top: 24px; padding-top: 16px; border-top: 1px solid #e5e7eb; font-size: 11px; color: #9ca3af; display: flex; justify-content: space-between; }
    @media print { body { margin: 0; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="logo">Everikobo</div>
      <div style="color:#6b7280;font-size:13px;margin-top:4px;">Loan Readiness Report</div>
    </div>
    <div class="report-meta">
      <div>Date: ${esc(date)}</div>
      <div>Ref: ${ref}</div>
    </div>
  </div>
  <div class="section">
    <div class="section-title">Trader Information</div>
    <div class="row"><span class="label">Full Name</span><span class="value">${esc(profile.full_name)}</span></div>
    <div class="row"><span class="label">Business Name</span><span class="value">${esc(profile.business_name)}</span></div>
    <div class="row"><span class="label">Trade Type</span><span class="value">${esc(profile.trade_type)}</span></div>
    <div class="row"><span class="label">Location</span><span class="value">${esc(profile.location)}</span></div>
    <div class="row"><span class="label">Years in Business</span><span class="value">${profile.years_in_business != null ? `${profile.years_in_business} year(s)` : "—"}</span></div>
  </div>
  ${stats ? `<div class="section">
    <div class="section-title">Financial Summary (All Records)</div>
    <div class="row"><span class="label">Total Revenue Recorded</span><span class="value">₦${stats.totalIncome.toLocaleString("en-NG")}</span></div>
    <div class="row"><span class="label">Total Expenses Recorded</span><span class="value">₦${stats.totalExpenses.toLocaleString("en-NG")}</span></div>
    <div class="row"><span class="label">Net Profit</span><span class="value">₦${(stats.totalIncome - stats.totalExpenses).toLocaleString("en-NG")}</span></div>
    <div class="row"><span class="label">Days of Records</span><span class="value">${stats.daysTracked} day(s)</span></div>
  </div>` : ""}
  <div class="section">
    <div class="section-title">EveriScore</div>
    <div class="score-box">
      <div class="score-big">${score != null ? `${score}/100` : "Not yet scored"}</div>
      <div class="tier-label">${tierLabel}</div>
      <div class="tier-desc">${tierDesc}</div>
    </div>
  </div>
  ${packForm.amount ? `<div class="section">
    <div class="section-title">Loan Request Details</div>
    <div class="row"><span class="label">Amount Requested</span><span class="value">₦${parseFloat(packForm.amount).toLocaleString("en-NG")}</span></div>
    <div class="row"><span class="label">Repayment Period</span><span class="value">${packForm.period} months</span></div>
    ${packForm.purpose ? `<div class="row"><span class="label">Purpose</span><span class="value">${esc(packForm.purpose)}</span></div>` : ""}
  </div>` : ""}
  ${fraudResult ? `<div class="section">
    <div class="section-title">Record Integrity Check</div>
    <div class="integrity-box">
      <div class="row" style="border:none;padding:0 0 8px;"><span class="label">Integrity Score</span><span class="value" style="color:#16a34a;">${Math.round(fraudResult.integrity_score * 100)}%</span></div>
      <div style="color:#374151;font-size:13px;">${fraudResult.flag_count === 0 ? "All records passed integrity checks. No anomalies detected." : `${fraudResult.flag_count} flag(s) detected. Trader is aware and working to resolve.`}</div>
    </div>
  </div>` : ""}
  <div class="disclaimer">
    <strong>Important:</strong> This document was prepared by Everikobo based on business records provided by the trader above. Everikobo is a financial record management tool — not a financial institution — and does not guarantee loan approval. Present this report at any Microfinance Bank of your choice alongside your original documents and valid ID.
  </div>
  <div class="footer">
    <span>Everikobo · Helping informal traders access formal finance</span>
    <span>This report is valid for 30 days from the date above</span>
  </div>
</body>
</html>`);

    reportWindow.document.close();
    setTimeout(() => reportWindow.print(), 400);
    setGenerated(true);
  }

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

        {/* EveriScore banner */}
        <div className={`rounded-2xl border p-5 flex items-start gap-4 ${tierColors.bg} ${tierColors.border}`}>
          <ShieldCheck className={`h-6 w-6 shrink-0 mt-0.5 ${tierColors.text}`} />
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <p className={`font-semibold ${tierColors.text}`}>
                EveriScore:{" "}
                {profile?.obsidian_score != null
                  ? `${Math.round(profile.obsidian_score * 100)}/100`
                  : "Not scored yet"}
              </p>
              <Badge variant={TIER_BADGE[tier]}>{scoreTierLabel(tier)}</Badge>
            </div>
            <p className={`text-sm ${tierColors.text} opacity-80`}>
              {isGreen && "Strong records. You qualify for direct applications through Everikobo."}
              {tier === "YELLOW" && "Getting there. Reach Loan Ready status to unlock direct MFB applications."}
              {tier === "RED" && "Add at least 30 days of records to get a full EveriScore."}
            </p>
          </div>
        </div>

        {/* Two paths */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Path 1 — Direct application */}
          <Card className={!isGreen ? "opacity-70" : ""}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Send className="h-4 w-4 text-brand-600" />
                Apply through Everikobo
              </CardTitle>
              {!isGreen && (
                <span className="flex items-center gap-1 text-xs text-gray-400">
                  <Lock className="h-3 w-3" />
                  Loan Ready required
                </span>
              )}
            </CardHeader>

            {!isGreen ? (
              <div className="py-4 text-center space-y-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 mx-auto">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <p className="text-sm text-gray-500">
                  Once you reach <span className="font-semibold text-success-600">Loan Ready</span> tier,
                  Everikobo will forward your application directly to a partner MFB on your behalf.
                </p>
              </div>
            ) : submitted ? (
              <div className="py-4 flex flex-col items-center gap-3 text-center">
                <CheckCircle className="h-10 w-10 text-success-600" />
                <p className="font-semibold text-gray-900">Application submitted</p>
                <p className="text-sm text-gray-500 max-w-xs">
                  Your verified records and EveriScore have been forwarded to{" "}
                  <span className="font-medium text-gray-800">{submitted.mfb}</span>. They will review
                  and contact you within 3–5 business days.
                </p>
                <p className="text-xs text-gray-400">Ref: {submitted.ref}</p>
              </div>
            ) : (
              <>
                <p className="text-sm text-gray-500 mb-4">
                  We forward your application — including your EveriScore and verified records — directly to a partner MFB.
                </p>
                <form onSubmit={handleDirectApply} className="space-y-3">
                  <Select
                    label="Partner MFB"
                    value={applyForm.mfb}
                    onChange={(e) => setApplyForm((f) => ({ ...f, mfb: e.target.value }))}
                  >
                    {PARTNER_MFBS.map((m) => (
                      <option key={m.name} value={m.name}>
                        {m.name} — up to {formatNaira(m.maxLoan)}
                      </option>
                    ))}
                  </Select>
                  <Input
                    label="Amount needed (₦)"
                    type="number"
                    placeholder="e.g. 200000"
                    value={applyForm.amount}
                    onChange={(e) => setApplyForm((f) => ({ ...f, amount: e.target.value }))}
                    required
                    min={1000}
                  />
                  <Select
                    label="Repayment period"
                    value={applyForm.period}
                    onChange={(e) => setApplyForm((f) => ({ ...f, period: e.target.value }))}
                  >
                    <option value="3">3 months</option>
                    <option value="6">6 months</option>
                    <option value="12">12 months</option>
                    <option value="18">18 months</option>
                    <option value="24">24 months</option>
                  </Select>
                  <Textarea
                    label="Purpose of loan"
                    placeholder="e.g. Purchase additional stock before festive season"
                    value={applyForm.purpose}
                    onChange={(e) => setApplyForm((f) => ({ ...f, purpose: e.target.value }))}
                    required
                  />
                  {submitError && (
                    <p className="text-sm text-danger-600 bg-danger-50 rounded-lg px-3 py-2">{submitError}</p>
                  )}
                  <div className="flex justify-end pt-1">
                    <Button type="submit" loading={submitting}>
                      <Send className="h-4 w-4" />
                      Submit application
                    </Button>
                  </div>
                </form>
              </>
            )}
          </Card>

          {/* Path 2 — Generate Loan Pack */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Printer className="h-4 w-4 text-gray-600" />
                Generate Loan Pack
              </CardTitle>
              <Badge variant="default" className="text-xs">All tiers</Badge>
            </CardHeader>
            <p className="text-sm text-gray-500 mb-4">
              Generate a printable document and take it to any bank of your choice yourself.
            </p>
            <div className="space-y-3">
              <Input
                label="Amount needed (₦) — optional"
                type="number"
                placeholder="e.g. 200000"
                value={packForm.amount}
                onChange={(e) => setPackForm((f) => ({ ...f, amount: e.target.value }))}
                min={1000}
              />
              <Select
                label="Repayment period"
                value={packForm.period}
                onChange={(e) => setPackForm((f) => ({ ...f, period: e.target.value }))}
              >
                <option value="3">3 months</option>
                <option value="6">6 months</option>
                <option value="12">12 months</option>
                <option value="18">18 months</option>
                <option value="24">24 months</option>
              </Select>
              <Textarea
                label="Purpose — optional"
                placeholder="e.g. Purchase additional stock before festive season"
                value={packForm.purpose}
                onChange={(e) => setPackForm((f) => ({ ...f, purpose: e.target.value }))}
              />
              <div className="flex items-center justify-between pt-1">
                {generated && (
                  <p className="text-xs text-success-600 flex items-center gap-1">
                    <CheckCircle className="h-3.5 w-3.5" />
                    Check the new tab — Print or Save as PDF
                  </p>
                )}
                <Button variant="outline" onClick={generateReport} className="ml-auto">
                  <Printer className="h-4 w-4" />
                  {generated ? "Regenerate" : "Generate"}
                </Button>
              </div>
            </div>
          </Card>
        </div>

        {/* Integrity check + MFB directory */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Record Integrity Check</CardTitle>
            </CardHeader>
            <p className="text-sm text-gray-500 mb-4">
              Runs before your application is forwarded. Result appears in your Loan Pack too.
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
                      : `${fraudResult.flag_count} flag${fraudResult.flag_count !== 1 ? "s" : ""} found`}
                  </p>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-500">Integrity Score</span>
                    <span className="font-medium">{Math.round(fraudResult.integrity_score * 100)}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        fraudResult.integrity_score > 0.8
                          ? "bg-success-500"
                          : fraudResult.integrity_score > 0.5
                          ? "bg-warning-500"
                          : "bg-danger-500"
                      }`}
                      style={{ width: `${Math.round(fraudResult.integrity_score * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <Button variant="outline" onClick={runFraudCheck} loading={fraudLoading}>
                <ShieldCheck className="h-4 w-4" />
                Run integrity check
              </Button>
            )}
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-gray-400" />
                MFB Directory
              </CardTitle>
            </CardHeader>
            <p className="text-sm text-gray-500 mb-3">
              Reference list — typical minimum tier and max loan at each bank.
            </p>
            <ul className="space-y-0">
              {MFB_DIRECTORY.map((mfb) => (
                <li key={mfb.name} className="flex items-start justify-between py-2.5 border-b border-gray-50 last:border-0 gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{mfb.name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{mfb.description}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="text-xs text-gray-500">{formatNaira(mfb.maxLoan)} max</span>
                    <Badge variant={TIER_BADGE[mfb.typicalTier]} className="text-[10px] px-1.5">
                      {scoreTierLabel(mfb.typicalTier)}+
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>

      </div>
    </div>
  );
}
