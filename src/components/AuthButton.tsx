"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";

export default function AuthButton() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Only create the Supabase client in the browser (env vars not available at SSG time)
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) { setLoading(false); return; }
    const { createClient } = require("@/lib/supabase/client");
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }: { data: { user: User | null } }) => {
      setUser(data.user);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_: string, session: { user: User } | null) => {
      setUser(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  if (loading) return <div className="w-20 h-8 bg-[#2A2A2A] rounded-full animate-pulse" />;

  if (user) {
    const displayName = user.user_metadata?.full_name ?? user.email?.split("@")[0] ?? "You";
    const initials = displayName.slice(0, 2).toUpperCase();
    const avatarUrl = user.user_metadata?.avatar_url as string | undefined;
    return (
      <Link href="/dashboard" className="flex items-center gap-2">
        {avatarUrl ? (
          <img src={avatarUrl} alt={displayName} className="w-8 h-8 rounded-full" />
        ) : (
          <div className="w-8 h-8 rounded-full klyps-gradient flex items-center justify-center text-xs font-bold text-white">
            {initials}
          </div>
        )}
        <span className="text-sm text-[#F9FAFB] hidden sm:block">{displayName.split(" ")[0]}</span>
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Link href="/login" className="text-sm text-[#6B7280] hover:text-white transition-colors">
        Sign in
      </Link>
      <Link
        href="/login"
        className="px-4 py-2 rounded-full text-sm font-medium klyps-gradient text-white hover:opacity-90 transition-opacity"
      >
        Start Editing
      </Link>
    </div>
  );
}
