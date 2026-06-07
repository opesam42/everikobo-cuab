"use client";

import { Menu } from "lucide-react";
import { useSidebar } from "@/lib/sidebar-context";

export function HamburgerButton() {
  const { toggle } = useSidebar();
  return (
    <button
      onClick={toggle}
      className="md:hidden p-2 rounded-xl text-gray-500 hover:bg-gray-100 transition-colors"
      aria-label="Open menu"
    >
      <Menu className="h-5 w-5" />
    </button>
  );
}
