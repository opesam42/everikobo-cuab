"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, ArrowRight } from "lucide-react";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { tradeTypeOptions } from "@/lib/utils";

const STEPS = ["Your Business", "Location", "Financials"];

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClient();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    full_name: "",
    business_name: "",
    trade_type: "general_trade",
    years_in_business: "",
    location: "",
    phone: "",
    monthly_revenue_estimate: "",
  });

  function set(field: keyof typeof form, val: string) {
    setForm((f) => ({ ...f, [field]: val }));
  }

  async function handleFinish() {
    setSaving(true);
    setError(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("Session expired — please sign in again");
      setSaving(false);
      return;
    }

    const { error } = await supabase.from("users").upsert({
      id: user.id,
      full_name: form.full_name || null,
      business_name: form.business_name || null,
      trade_type: form.trade_type,
      years_in_business: form.years_in_business ? parseInt(form.years_in_business) : null,
      location: form.location || null,
      phone: form.phone || null,
      monthly_revenue_estimate: form.monthly_revenue_estimate
        ? parseFloat(form.monthly_revenue_estimate)
        : null,
      onboarding_complete: true,
    });

    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }

    router.push("/dashboard");
  }

  const tradeOptions = tradeTypeOptions();

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
        {/* Progress */}
        <div className="flex items-center gap-2 mb-8">
          {STEPS.map((label, i) => (
            <div key={label} className="flex items-center gap-2">
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                  i < step
                    ? "bg-success-600 text-white"
                    : i === step
                    ? "bg-brand-700 text-white"
                    : "bg-gray-100 text-gray-400"
                }`}
              >
                {i < step ? <CheckCircle className="h-4 w-4" /> : i + 1}
              </div>
              <span className={`text-xs font-medium ${i === step ? "text-gray-900" : "text-gray-400"}`}>
                {label}
              </span>
              {i < STEPS.length - 1 && (
                <div className={`h-px w-8 ${i < step ? "bg-success-400" : "bg-gray-200"}`} />
              )}
            </div>
          ))}
        </div>

        {/* Step 0 — Business */}
        {step === 0 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Your Business</h2>
              <p className="text-sm text-gray-500 mt-1">Tell us what you sell or do</p>
            </div>
            <Input
              label="Your full name"
              placeholder="e.g. Amaka Okafor"
              value={form.full_name}
              onChange={(e) => set("full_name", e.target.value)}
            />
            <Input
              label="Business name (optional)"
              placeholder="e.g. Amaka Fresh Foods"
              value={form.business_name}
              onChange={(e) => set("business_name", e.target.value)}
            />
            <Select
              label="Type of business"
              value={form.trade_type}
              onChange={(e) => set("trade_type", e.target.value)}
            >
              {tradeOptions.map(({ value, label }) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </Select>
            <Input
              label="Years in business"
              type="number"
              placeholder="e.g. 3"
              value={form.years_in_business}
              onChange={(e) => set("years_in_business", e.target.value)}
              min={0}
            />
          </div>
        )}

        {/* Step 1 — Location */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Location</h2>
              <p className="text-sm text-gray-500 mt-1">Helps us match you to relevant MFBs</p>
            </div>
            <Input
              label="City / LGA"
              placeholder="e.g. Onitsha, Anambra"
              value={form.location}
              onChange={(e) => set("location", e.target.value)}
            />
            <Input
              label="Phone number (optional)"
              type="tel"
              placeholder="e.g. 08012345678"
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
            />
          </div>
        )}

        {/* Step 2 — Financials */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Financial Estimate</h2>
              <p className="text-sm text-gray-500 mt-1">
                A rough estimate — your verified records will replace this
              </p>
            </div>
            <Input
              label="Estimated monthly revenue (₦)"
              type="number"
              placeholder="e.g. 150000"
              value={form.monthly_revenue_estimate}
              onChange={(e) => set("monthly_revenue_estimate", e.target.value)}
              hint="Don't worry about being exact — your scanned records are what counts"
            />
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl bg-danger-50 px-4 py-3 text-sm text-danger-700">
            {error}
          </div>
        )}

        <div className="mt-8 flex gap-3">
          {step > 0 && (
            <Button variant="outline" onClick={() => setStep((s) => s - 1)} disabled={saving}>
              Back
            </Button>
          )}
          {step < STEPS.length - 1 ? (
            <Button fullWidth onClick={() => setStep((s) => s + 1)}>
              Continue
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button fullWidth onClick={handleFinish} loading={saving}>
              Finish setup
            </Button>
          )}
        </div>

        <button
          className="mt-4 text-xs text-gray-400 hover:text-gray-600 w-full text-center"
          onClick={handleFinish}
        >
          Skip for now
        </button>
      </div>
    </div>
  );
}
