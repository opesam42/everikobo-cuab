"use client";

import { useState, useRef, useEffect } from "react";
import { Bell, LogOut, User as UserIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface HeaderActionsProps {
  initials: string;
  userName?: string | null;
  email?: string | null;
}

export function HeaderActions({ initials, userName, email }: HeaderActionsProps) {
  const [userOpen, setUserOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const userRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserOpen(false);
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <div className="flex items-center gap-2">
      {/* Bell */}
      <div ref={bellRef} className="relative">
        <button
          onClick={() => { setBellOpen((v) => !v); setUserOpen(false); }}
          className="relative rounded-xl p-2 text-gray-500 hover:bg-gray-100 transition-colors"
        >
          <Bell className="h-4 w-4" />
        </button>

        {bellOpen && (
          <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-2xl border border-gray-100 shadow-lg z-50 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-50">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Notifications</p>
            </div>
            <div className="flex flex-col items-center justify-center py-8 gap-2">
              <Bell className="h-6 w-6 text-gray-200" />
              <p className="text-sm text-gray-400">No notifications yet</p>
            </div>
          </div>
        )}
      </div>

      {/* Avatar */}
      <div ref={userRef} className="relative">
        <button
          onClick={() => { setUserOpen((v) => !v); setBellOpen(false); }}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-700 text-white text-[11px] font-bold select-none hover:bg-brand-800 transition-colors tracking-tight"
        >
          {initials}
        </button>

        {userOpen && (
          <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl border border-gray-100 shadow-lg z-50 overflow-hidden">
            {(userName || email) && (
              <div className="px-4 py-3 border-b border-gray-50">
                {userName && <p className="text-sm font-semibold text-gray-900 truncate">{userName}</p>}
                {email && <p className="text-xs text-gray-400 mt-0.5 truncate">{email}</p>}
              </div>
            )}
            <div className="py-1">
              <Link
                href="/profile"
                onClick={() => setUserOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <UserIcon className="h-4 w-4 text-gray-400 shrink-0" />
                Profile
              </Link>
            </div>
            <div className="border-t border-gray-100 py-1">
              <button
                onClick={handleSignOut}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
              >
                <LogOut className="h-4 w-4 text-red-400 shrink-0" />
                Sign out
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
