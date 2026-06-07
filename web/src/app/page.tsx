import Link from "next/link";
import { BookOpen, Camera, ShieldCheck, Sparkles, ArrowRight, CheckCircle } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <header className="sticky top-0 z-20 border-b border-gray-100 bg-white/80 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-700">
              <BookOpen className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="text-sm font-bold text-gray-900">Everikobo</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-sm font-medium text-white hover:bg-brand-800 transition-colors"
            >
              Get started
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-4 py-1.5 text-xs font-medium text-brand-700 mb-8">
          <ShieldCheck className="h-3.5 w-3.5" />
          Trusted by traders across Nigeria
        </div>

        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 leading-tight tracking-tight max-w-3xl mx-auto">
          Turn your notebook records into{" "}
          <span className="text-brand-700">verified loan documents</span>
        </h1>

        <p className="mt-6 text-lg text-gray-500 max-w-xl mx-auto leading-relaxed">
          Microfinance banks need proof of your cash flow. Everikobo scans your
          handwritten notebooks with AI, verifies the records, and generates the
          financial history banks trust.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-800 transition-colors shadow-sm"
          >
            Start for free
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-6 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            I already have an account
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-gray-50 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-bold text-gray-900 mb-12">
            Three steps to loan readiness
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
            {[
              {
                step: "01",
                icon: Camera,
                title: "Scan your notebook",
                body: "Take a photo of any page from your business notebook. Our AI reads your handwriting and extracts every income and expense entry automatically.",
              },
              {
                step: "02",
                icon: ShieldCheck,
                title: "Records get verified",
                body: "Our fraud detection engine cross-checks your entries for consistency. Clean records earn a higher Obsidian Score — the number MFBs trust.",
              },
              {
                step: "03",
                icon: Sparkles,
                title: "Apply with confidence",
                body: "Your verified records serve as supporting documents for your loan application. Higher scores unlock larger loan amounts.",
              },
            ].map(({ step, icon: Icon, title, body }) => (
              <div key={step} className="relative bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                <span className="text-4xl font-black text-gray-100 select-none absolute top-4 right-5">
                  {step}
                </span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 mb-4">
                  <Icon className="h-5 w-5 text-brand-700" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                Everything you need to qualify for a loan
              </h2>
              <ul className="space-y-4">
                {[
                  { title: "AI Notebook Scanner", desc: "Reads handwritten records in seconds — income, expenses, dates, and categories." },
                  { title: "Fraud Detection", desc: "Catches backdated entries and suspicious patterns before they hurt your score." },
                  { title: "EverScore", desc: "A single creditworthiness number — GREEN means you're loan ready." },
                  { title: "AI Financial Advisor", desc: "Ask questions about your business in plain English. Get answers based on your real numbers." },
                  { title: "Loan Application Builder", desc: "Packages your verified records into the format microfinance banks require." },
                ].map(({ title, desc }) => (
                  <li key={title} className="flex gap-3">
                    <CheckCircle className="h-5 w-5 text-success-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{title}</p>
                      <p className="text-sm text-gray-500">{desc}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Score preview card */}
            <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
              <p className="text-xs font-medium text-gray-500 mb-4 uppercase tracking-wide">
                Your EverScore
              </p>
              <div className="flex items-center gap-4 mb-6">
                <div className="relative h-20 w-20">
                  <svg viewBox="0 0 36 36" className="h-20 w-20 -rotate-90">
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e5e7eb" strokeWidth="3" />
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke="#059669" strokeWidth="3"
                      strokeDasharray="78 100" strokeLinecap="round" />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-gray-900">78</span>
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success-50 px-3 py-1 text-xs font-semibold text-success-700 border border-success-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-success-500" />
                    Loan Ready
                  </span>
                  <p className="mt-2 text-xs text-gray-500 max-w-[180px] leading-relaxed">
                    78% score — qualifies for up to ₦500,000 from partner MFBs
                  </p>
                </div>
              </div>
              {[
                { label: "Consistency", val: 85 },
                { label: "Revenue Trend", val: 72 },
                { label: "Gross Margin", val: 68 },
              ].map(({ label, val }) => (
                <div key={label} className="mb-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-500">{label}</span>
                    <span className="font-medium text-gray-700">{val}%</span>
                  </div>
                  <div className="h-1.5 bg-gray-200 rounded-full">
                    <div className="h-full bg-brand-600 rounded-full" style={{ width: `${val}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-brand-700 py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4">
            Start building your loan readiness today
          </h2>
          <p className="text-brand-200 mb-8 text-base">
            Free to use. No bank account required. Scan your first notebook in minutes.
          </p>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-8 py-3 text-sm font-semibold text-brand-700 hover:bg-brand-50 transition-colors shadow-sm"
          >
            Create a free account
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-700">
              <BookOpen className="h-3 w-3 text-white" />
            </div>
            <span className="text-xs font-bold text-gray-900">Everikobo</span>
          </div>
          <p className="text-xs text-gray-400">
            © {new Date().getFullYear()} Everikobo. Built for Nigeria&apos;s informal traders.
          </p>
        </div>
      </footer>
    </div>
  );
}
