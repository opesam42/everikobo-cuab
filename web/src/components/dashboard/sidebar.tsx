"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Camera,
  FileText,
  Sparkles,
  Banknote,
  User,
  BookOpen,
  LogOut,
  X,
  BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { useSidebar } from "@/lib/sidebar-context";

const navItems = [
  { href: "/dashboard", label: "Dashboard",        icon: LayoutDashboard },
  { href: "/scan",      label: "Scan Notebook",    icon: Camera },
  { href: "/records",   label: "Records",          icon: FileText },
  { href: "/pnl",       label: "P&L Report",       icon: BarChart3 },
  { href: "/insights",  label: "AI Insights",      icon: Sparkles },
  { href: "/loan",      label: "Loan Application", icon: Banknote },
  { href: "/profile",   label: "Profile",          icon: User },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const { open, close } = useSidebar();

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  function isActive(href: string) {
    return href === "/dashboard"
      ? pathname === "/dashboard"
      : pathname.startsWith(href);
  }

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-20 bg-black/40 md:hidden"
          onClick={close}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 w-64 flex flex-col bg-white border-r border-gray-100 shadow-sm",
          "transition-transform duration-300 ease-in-out",
          open ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        {/* Logo row */}
        <div className="flex items-center justify-between px-6 h-16 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-700">
              <BookOpen className="h-4 w-4 text-white" />
            </div>
            <span className="text-base font-bold text-gray-900 tracking-tight">
              Everikobo
            </span>
          </div>
          <button
            className="md:hidden p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            onClick={close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={close}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-brand-50 text-brand-700"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-brand-700" : "text-gray-400"
                  )}
                />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Sign out */}
        <div className="shrink-0 px-3 pb-4">
          <button
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-500 hover:bg-red-50 transition-colors"
          >
            <LogOut className="h-4 w-4 text-red-400" />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
