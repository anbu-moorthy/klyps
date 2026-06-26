"use client";

import type { AspectRatio, Platform } from "@/types/editor";

interface Props {
  aspectRatio: AspectRatio;
  targetPlatform: Platform;
  onReframe: (ratio: AspectRatio, platform: Platform) => void;
}

const PLATFORMS: {
  id: Platform;
  label: string;
  ratio: AspectRatio;
  icon: string;
  desc: string;
  w: number;
  h: number;
}[] = [
  { id: "tiktok",  label: "TikTok",           ratio: "9:16", icon: "🎵", desc: "Vertical short-form", w: 9,  h: 16 },
  { id: "reels",   label: "Instagram Reels",   ratio: "9:16", icon: "📸", desc: "Vertical story",      w: 9,  h: 16 },
  { id: "youtube", label: "YouTube Shorts",    ratio: "9:16", icon: "▶️", desc: "Vertical short",      w: 9,  h: 16 },
  { id: "custom",  label: "YouTube Standard",  ratio: "16:9", icon: "🖥",  desc: "Landscape widescreen", w: 16, h: 9 },
];

const RATIOS: { ratio: AspectRatio; label: string; desc: string; w: number; h: number }[] = [
  { ratio: "9:16", label: "9:16", desc: "TikTok / Reels / Shorts", w: 9,  h: 16 },
  { ratio: "1:1",  label: "1:1",  desc: "Instagram feed",          w: 1,  h: 1  },
  { ratio: "16:9", label: "16:9", desc: "YouTube / Landscape",     w: 16, h: 9  },
  { ratio: "4:5",  label: "4:5",  desc: "Instagram portrait",      w: 4,  h: 5  },
];

export default function ReframePanel({ aspectRatio, targetPlatform, onReframe }: Props) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-xs text-[#6B7280] mb-3">
          Smart Reframe auto-crops your video to fit each platform. Content is kept centred.
        </p>

        {/* Quick platform presets */}
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-2">Quick Presets</p>
        <div className="flex flex-col gap-1.5">
          {PLATFORMS.map((p) => {
            const isActive = targetPlatform === p.id;
            const scale = 32;
            const boxW = Math.round((p.w / Math.max(p.w, p.h)) * scale);
            const boxH = Math.round((p.h / Math.max(p.w, p.h)) * scale);
            return (
              <button
                key={p.id}
                onClick={() => onReframe(p.ratio, p.id)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all text-left ${
                  isActive
                    ? "border-[#7C3AED] bg-[#7C3AED]/20"
                    : "border-[#2A2A2A] bg-[#1A1A1A] hover:border-[#6B7280]"
                }`}
              >
                {/* Aspect ratio visual */}
                <div
                  className={`rounded border-2 shrink-0 ${isActive ? "border-[#A78BFA]" : "border-[#3A3A3A]"}`}
                  style={{ width: boxW, height: boxH }}
                />
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${isActive ? "text-[#A78BFA]" : "text-[#F9FAFB]"}`}>
                    {p.icon} {p.label}
                  </p>
                  <p className="text-xs text-[#6B7280]">{p.desc} · {p.ratio}</p>
                </div>
                {isActive && (
                  <span className="text-xs text-[#7C3AED] font-bold shrink-0">✓</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Manual aspect ratio */}
      <div>
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-2">Aspect Ratio</p>
        <div className="grid grid-cols-2 gap-2">
          {RATIOS.map((r) => {
            const isActive = aspectRatio === r.ratio;
            const scale = 28;
            const boxW = Math.round((r.w / Math.max(r.w, r.h)) * scale);
            const boxH = Math.round((r.h / Math.max(r.w, r.h)) * scale);
            return (
              <button
                key={r.ratio}
                onClick={() => onReframe(r.ratio, targetPlatform)}
                className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${
                  isActive
                    ? "border-[#7C3AED] bg-[#7C3AED]/20"
                    : "border-[#2A2A2A] bg-[#1A1A1A] hover:border-[#6B7280]"
                }`}
              >
                <div
                  className={`rounded border-2 ${isActive ? "border-[#A78BFA]" : "border-[#3A3A3A]"}`}
                  style={{ width: boxW, height: boxH }}
                />
                <div className="text-center">
                  <p className={`text-xs font-bold ${isActive ? "text-[#A78BFA]" : "text-[#F9FAFB]"}`}>
                    {r.label}
                  </p>
                  <p className="text-[10px] text-[#6B7280]">{r.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-3 rounded-xl bg-[#7C3AED]/10 border border-[#7C3AED]/20">
        <p className="text-xs text-[#A78BFA] font-medium mb-1">✨ AI Smart Reframe <span className="text-[#6B7280] font-normal">(Pro)</span></p>
        <p className="text-xs text-[#6B7280]">
          AI detects faces & subjects and keeps them centred during reframe — no manual cropping needed.
        </p>
      </div>
    </div>
  );
}
