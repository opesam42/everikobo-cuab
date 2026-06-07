"use client";

import { usePathname } from "next/navigation";
import { HamburgerButton } from "./hamburger-button";
import { HeaderActions } from "./header-actions";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/scan":      "Scan Notebook",
  "/records":   "Records",
  "/insights":  "AI Insights",
  "/loan":      "Loan Application",
  "/profile":   "Profile",
};

interface HeaderProps {
  fullName?: string | null;
  email?: string | null;
}

export function Header({ fullName, email }: HeaderProps) {
  const pathname = usePathname();
  const title = PAGE_TITLES[pathname];

  const firstName = (fullName ?? email?.split("@")[0] ?? "Trader").split(" ")[0];

  function getInitials(): string {
    if (fullName) {
      const parts = fullName.trim().split(/\s+/);
      return parts.length >= 2
        ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
        : parts[0][0].toUpperCase();
    }
    if (email) {
      const firstLetter = email.match(/[a-zA-Z]/)?.[0];
      return firstLetter ? firstLetter.toUpperCase() : "U";
    }
    return "U";
  }

  return (
    <header className="sticky top-0 z-10 h-16 border-b border-gray-100 bg-white flex items-center justify-between px-4 sm:px-6 shrink-0">
      <div className="flex items-center gap-3">
        <HamburgerButton />
        <h1 className="text-base font-semibold text-gray-900">
          {title ?? firstName}
        </h1>
      </div>

      <HeaderActions initials={getInitials()} userName={fullName ?? email?.split("@")[0]} email={email} />
    </header>
  );
}
