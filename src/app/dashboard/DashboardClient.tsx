"use client";

import { useCallback } from "react";
import Link from "next/link";
import UpgradeButton from "@/components/UpgradeButton";
import type { User } from "@supabase/supabase-js";

interface Props {
  user: User;
}

const FREE_EXPORT_LIMIT = 3;

const PLACEHOLDER_PROJECTS = [
  { id: "1", name: "Product Demo Reel", platform: "TikTok", duration: "0:28", date: "Today", status: "exported" },
  { id: "2", name: "Team Intro Video",  platform: "Reels",  duration: "0:44", date: "Yesterday", status: "draft" },
];

export default function DashboardClient({ user }: Props) {
  const exportsUsed = 1; // Will be fetched from DB in full implementation
  const exportsLeft = Math.max(0, FREE_EXPORT_LIMIT - exportsUsed);
  const isPro = false;

  const handleSignOut = useCallback(async () => {
    const { createClient } = require("@/lib/supabase/client");
    await createClient().auth.signOut();
    window.location.href = "/";
  }, []);

  const displayName = user.user_metadata?.full_name ?? user.email?.split("@")[0] ?? "Creator";
  const avatarUrl = user.user_metadata?.avatar_url as string | undefined;
  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-[#0F0F0F]">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b border-[#2A2A2A]">
        <Link href="/" className="text-xl font-bold klyps-gradient-text">Klyps</Link>
        <div className="flex items-center gap-3">
          <Link
            href="/editor"
            className="px-4 py-2 rounded-full text-sm font-medium klyps-gradient text-white hover:opacity-90 transition-opacity"
          >
            + New Project
          </Link>
          <div className="relative group">
            <button className="flex items-center gap-2">
              {avatarUrl ? (
                <img src={avatarUrl} alt={displayName} className="w-8 h-8 rounded-full" />
              ) : (
                <div className="w-8 h-8 rounded-full klyps-gradient flex items-center justify-center text-xs font-bold text-white">
                  {initials}
                </div>
              )}
            </button>
            {/* Dropdown */}
            <div className="absolute right-0 top-10 w-44 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl py-1 hidden group-hover:block shadow-xl z-10">
              <div className="px-3 py-2 border-b border-[#2A2A2A]">
                <p className="text-xs font-medium text-[#F9FAFB] truncate">{displayName}</p>
                <p className="text-[10px] text-[#6B7280] truncate">{user.email}</p>
              </div>
              <Link href="/editor" className="block px-3 py-2 text-xs text-[#6B7280] hover:text-white hover:bg-[#2A2A2A] transition-colors">
                ✏️ Editor
              </Link>
              <button
                onClick={handleSignOut}
                className="w-full text-left px-3 py-2 text-xs text-[#6B7280] hover:text-red-400 hover:bg-[#2A2A2A] transition-colors"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-10 flex flex-col gap-8">
        {/* Welcome */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#F9FAFB]">
              Hey, {displayName.split(" ")[0]} 👋
            </h1>
            <p className="text-sm text-[#6B7280] mt-1">Ready to go viral?</p>
          </div>
          <Link
            href="/editor"
            className="px-5 py-2.5 rounded-full text-sm font-semibold klyps-gradient text-white hover:opacity-90 transition-opacity"
          >
            + New Project
          </Link>
        </div>

        {/* Plan usage */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Exports */}
          <div className="p-5 rounded-2xl bg-[#1A1A1A] border border-[#2A2A2A]">
            <p className="text-xs text-[#6B7280] mb-1">Exports this month</p>
            <p className="text-3xl font-bold text-[#F9FAFB]">
              {exportsUsed}
              <span className="text-base font-normal text-[#6B7280]">/{FREE_EXPORT_LIMIT}</span>
            </p>
            <div className="h-1.5 bg-[#2A2A2A] rounded-full mt-3 overflow-hidden">
              <div
                className="h-full klyps-gradient rounded-full"
                style={{ width: `${(exportsUsed / FREE_EXPORT_LIMIT) * 100}%` }}
              />
            </div>
            <p className="text-xs text-[#6B7280] mt-1.5">{exportsLeft} exports remaining</p>
          </div>

          {/* Plan */}
          <div className="p-5 rounded-2xl bg-[#1A1A1A] border border-[#2A2A2A]">
            <p className="text-xs text-[#6B7280] mb-1">Current plan</p>
            <p className="text-2xl font-bold text-[#F9FAFB]">{isPro ? "Pro" : "Free"}</p>
            {!isPro && (
              <UpgradeButton
                label="Upgrade to Pro"
                className="mt-3 px-3 py-1.5 rounded-full text-xs"
                variant="gradient"
              />
            )}
          </div>

          {/* Projects */}
          <div className="p-5 rounded-2xl bg-[#1A1A1A] border border-[#2A2A2A]">
            <p className="text-xs text-[#6B7280] mb-1">Total projects</p>
            <p className="text-3xl font-bold text-[#F9FAFB]">{PLACEHOLDER_PROJECTS.length}</p>
            <p className="text-xs text-[#6B7280] mt-1">
              {PLACEHOLDER_PROJECTS.filter((p) => p.status === "draft").length} draft · {PLACEHOLDER_PROJECTS.filter((p) => p.status === "exported").length} exported
            </p>
          </div>
        </div>

        {/* Recent projects */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-[#F9FAFB]">Recent Projects</h2>
          </div>

          {PLACEHOLDER_PROJECTS.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-4 border-2 border-dashed border-[#2A2A2A] rounded-2xl">
              <p className="text-4xl">🎬</p>
              <p className="text-sm text-[#6B7280]">No projects yet. Upload a video to get started.</p>
              <Link
                href="/editor"
                className="px-5 py-2.5 rounded-full text-sm font-medium klyps-gradient text-white hover:opacity-90"
              >
                Start editing
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {PLACEHOLDER_PROJECTS.map((proj) => (
                <Link
                  key={proj.id}
                  href="/editor"
                  className="flex items-center gap-4 p-4 rounded-xl bg-[#1A1A1A] border border-[#2A2A2A] hover:border-[#7C3AED]/50 transition-colors group"
                >
                  <div className="w-10 h-10 rounded-lg klyps-gradient flex items-center justify-center text-lg shrink-0">
                    🎬
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#F9FAFB] group-hover:text-[#A78BFA] transition-colors">
                      {proj.name}
                    </p>
                    <p className="text-xs text-[#6B7280]">
                      {proj.platform} · {proj.duration} · {proj.date}
                    </p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    proj.status === "exported"
                      ? "bg-green-500/20 text-green-400"
                      : "bg-[#2A2A2A] text-[#6B7280]"
                  }`}>
                    {proj.status}
                  </span>
                  <span className="text-[#6B7280] group-hover:text-white transition-colors">→</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Pro upsell */}
        {!isPro && (
          <div className="p-6 rounded-2xl klyps-gradient flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="font-bold text-white text-lg">Unlock Klyps Pro</p>
              <p className="text-white/80 text-sm mt-0.5">
                Unlimited exports · 1080p/4K · No watermark · All AI features
              </p>
            </div>
            <UpgradeButton
              label="Upgrade — $9.99/mo"
              className="shrink-0 px-5 py-2.5 rounded-full text-sm"
              variant="white"
            />
          </div>
        )}
      </div>
    </div>
  );
}
