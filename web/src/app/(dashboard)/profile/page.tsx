"use client";

import { useState, useEffect } from "react";
import { Loader } from "lucide-react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { tradeTypeOptions } from "@/lib/utils";
import type { User } from "@/types";

export default function ProfilePage() {
  const supabase = createClient();
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    business_name: "",
    trade_type: "general_trade",
    location: "",
    years_in_business: "",
    monthly_revenue_estimate: "",
  });

  useEffect(() => {
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("users")
        .select("*")
        .eq("id", user.id)
        .single();

      if (data) {
        setProfile(data as User);
        setForm({
          full_name: data.full_name ?? "",
          phone: data.phone ?? "",
          business_name: data.business_name ?? "",
          trade_type: data.trade_type ?? "general_trade",
          location: data.location ?? "",
          years_in_business: data.years_in_business?.toString() ?? "",
          monthly_revenue_estimate: data.monthly_revenue_estimate?.toString() ?? "",
        });
      }
      setLoading(false);
    }
    load();
  }, [supabase]);

  function set(field: keyof typeof form, val: string) {
    setForm((f) => ({ ...f, [field]: val }));
    setSuccess(false);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from("users").update({
      full_name: form.full_name,
      phone: form.phone || null,
      business_name: form.business_name || null,
      trade_type: form.trade_type,
      location: form.location || null,
      years_in_business: form.years_in_business
        ? parseInt(form.years_in_business)
        : null,
      monthly_revenue_estimate: form.monthly_revenue_estimate
        ? parseFloat(form.monthly_revenue_estimate)
        : null,
      updated_at: new Date().toISOString(),
    }).eq("id", user.id);

    if (error) setError(error.message);
    else setSuccess(true);

    setSaving(false);
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader className="h-5 w-5 animate-spin text-gray-400" />
      </div>
    );
  }

  const tradeOptions = tradeTypeOptions();

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="page-container max-w-2xl space-y-6">
        {/* Avatar placeholder */}
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-700 text-white text-xl font-bold select-none tracking-tight">
            {(() => {
              const name = profile?.full_name;
              if (name) {
                const parts = name.trim().split(/\s+/);
                return parts.length >= 2
                  ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
                  : parts[0][0].toUpperCase();
              }
              return "U";
            })()}
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900">{profile?.full_name}</h2>
            <p className="text-sm text-gray-500 capitalize">
              {tradeOptions.find((t) => t.value === profile?.trade_type)?.label ??
                profile?.trade_type}
              {profile?.location ? ` · ${profile.location}` : ""}
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Personal Details</CardTitle>
          </CardHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full name"
                value={form.full_name}
                onChange={(e) => set("full_name", e.target.value)}
                required
              />
              <Input
                label="Phone number"
                type="tel"
                placeholder="08012345678"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
              />
            </div>

            <Input
              label="Business name"
              placeholder="e.g. Amaka Fresh Foods"
              value={form.business_name}
              onChange={(e) => set("business_name", e.target.value)}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                label="Location (City / LGA)"
                placeholder="e.g. Aba, Abia"
                value={form.location}
                onChange={(e) => set("location", e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Years in business"
                type="number"
                min={0}
                value={form.years_in_business}
                onChange={(e) => set("years_in_business", e.target.value)}
              />
              <Input
                label="Est. monthly revenue (₦)"
                type="number"
                placeholder="e.g. 150000"
                value={form.monthly_revenue_estimate}
                onChange={(e) => set("monthly_revenue_estimate", e.target.value)}
              />
            </div>

            {success && (
              <p className="text-sm text-success-600 bg-success-50 rounded-xl px-4 py-2">
                Profile saved successfully.
              </p>
            )}
            {error && (
              <p className="text-sm text-danger-600 bg-danger-50 rounded-xl px-4 py-2">
                {error}
              </p>
            )}

            <div className="flex justify-end">
              <Button type="submit" loading={saving}>
                Save changes
              </Button>
            </div>
          </form>
        </Card>

        {/* Score summary (read-only) */}
        <Card>
          <CardHeader>
            <CardTitle>EveriScore</CardTitle>
          </CardHeader>
          <div className="flex items-center gap-3">
            <div
              className={`text-2xl font-black ${
                profile?.score_tier === "GREEN"
                  ? "text-success-600"
                  : profile?.score_tier === "YELLOW"
                  ? "text-warning-600"
                  : "text-danger-500"
              }`}
            >
              {profile?.obsidian_score != null
                ? `${Math.round(profile.obsidian_score * 100)}`
                : "—"}
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900 capitalize">
                {profile?.score_tier?.toLowerCase() ?? "not scored"} tier
              </p>
              <p className="text-xs text-gray-400">
                Go to Dashboard → EveriScore to recalculate
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
