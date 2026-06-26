"use client";

import { useState } from "react";

interface Props {
  label?: string;
  className?: string;
  variant?: "gradient" | "white" | "outline";
}

export default function UpgradeButton({
  label = "Upgrade to Pro",
  className = "",
  variant = "gradient",
}: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpgrade = async () => {
    setLoading(true);
    setError(null);

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      setError("Auth not configured. Add Supabase keys to .env.local.");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/stripe/checkout", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to start checkout");
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setLoading(false);
    }
  };

  const base = "flex items-center justify-center gap-2 font-semibold transition-all disabled:opacity-50";
  const styles = {
    gradient: `${base} klyps-gradient text-white hover:opacity-90`,
    white: `${base} bg-white text-[#7C3AED] hover:bg-white/90`,
    outline: `${base} border border-[#7C3AED] text-[#A78BFA] hover:bg-[#7C3AED]/10`,
  };

  return (
    <div className="flex flex-col gap-1">
      <button
        onClick={handleUpgrade}
        disabled={loading}
        className={`${styles[variant]} ${className}`}
      >
        {loading ? (
          <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
        ) : (
          "✨"
        )}
        {loading ? "Redirecting..." : label}
      </button>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
