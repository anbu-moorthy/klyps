"use client";

import { useState, useCallback } from "react";
import type { VideoProject } from "@/types/editor";

interface Props {
  project: VideoProject;
}

interface ScoreResult {
  overall: number;
  breakdown: {
    hook: number;
    retention: number;
    shareability: number;
    cta: number;
    platformFit: number;
  };
  suggestions: string[];
  verdict: string;
}

const BREAKDOWN_LABELS: { key: keyof ScoreResult["breakdown"]; label: string; emoji: string }[] = [
  { key: "hook",         label: "Hook Strength",  emoji: "🎣" },
  { key: "retention",    label: "Retention",       emoji: "👁️" },
  { key: "shareability", label: "Shareability",    emoji: "🔁" },
  { key: "cta",          label: "CTA Clarity",     emoji: "📣" },
  { key: "platformFit",  label: "Platform Fit",    emoji: "🎯" },
];

function ScoreBar({ score }: { score: number }) {
  const color =
    score >= 80 ? "bg-green-500" : score >= 60 ? "bg-yellow-500" : "bg-red-500";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-[#2A2A2A] rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${color}`}
          style={{ width: `${score}%` }}
        />
      </div>
      <span className="text-xs tabular-nums w-8 text-right text-[#F9FAFB]">{score}</span>
    </div>
  );
}

export default function ViralScorePanel({ project }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScoreResult | null>(null);

  const hasCaptions = project.captions.length > 0;
  const totalDuration = project.clips.reduce(
    (sum, c) => sum + (c.trimEnd - c.trimStart), 0
  );

  const runScore = useCallback(async () => {
    if (!hasCaptions) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const transcript = project.captions.map((c) => c.text).join(" ");
      const res = await fetch("/api/viral-score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript,
          platform: project.targetPlatform,
          duration: totalDuration,
          title: project.name,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Scoring failed");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [project, hasCaptions, totalDuration]);

  const overallColor =
    result
      ? result.overall >= 80
        ? "text-green-400"
        : result.overall >= 60
        ? "text-yellow-400"
        : "text-red-400"
      : "text-[#6B7280]";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <span className="text-xl">📊</span>
        <div>
          <p className="text-sm font-semibold text-[#F9FAFB]">Viral Score</p>
          <p className="text-xs text-[#6B7280]">Claude rates your video's potential</p>
        </div>
        {result && (
          <span className={`ml-auto text-3xl font-black ${overallColor}`}>
            {result.overall}
          </span>
        )}
      </div>

      {!hasCaptions && (
        <div className="p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/30">
          <p className="text-xs text-yellow-400">⚠️ Generate captions first — the score uses your transcript.</p>
        </div>
      )}

      <button
        onClick={runScore}
        disabled={loading || !hasCaptions}
        className="w-full py-2.5 rounded-lg text-sm font-semibold klyps-gradient text-white hover:opacity-90 transition-opacity disabled:opacity-40 flex items-center justify-center gap-2"
      >
        {loading ? (
          <><span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />Scoring...</>
        ) : "📊 Get Viral Score"}
      </button>

      {error && <p className="text-xs text-red-400 bg-red-400/10 px-3 py-2 rounded-lg">{error}</p>}

      {result && (
        <div className="flex flex-col gap-3">
          {/* Verdict */}
          <div className="p-3 rounded-xl bg-[#7C3AED]/10 border border-[#7C3AED]/30">
            <p className="text-xs text-[#A78BFA] leading-relaxed">{result.verdict}</p>
          </div>

          {/* Breakdown */}
          <div className="flex flex-col gap-2 p-3 rounded-xl bg-[#1A1A1A] border border-[#2A2A2A]">
            <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-1">Score Breakdown</p>
            {BREAKDOWN_LABELS.map(({ key, label, emoji }) => (
              <div key={key}>
                <div className="flex justify-between mb-0.5">
                  <span className="text-[10px] text-[#6B7280]">{emoji} {label}</span>
                </div>
                <ScoreBar score={result.breakdown[key]} />
              </div>
            ))}
          </div>

          {/* Suggestions */}
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">How to improve</p>
            {result.suggestions.map((s, i) => (
              <div key={i} className="flex gap-2 p-2.5 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A]">
                <span className="text-[#7C3AED] font-bold text-xs shrink-0">{i + 1}.</span>
                <p className="text-xs text-[#6B7280] leading-relaxed">{s}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
