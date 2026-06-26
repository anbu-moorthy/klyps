"use client";

import { useState, useCallback } from "react";
import { generateId, formatDuration } from "@/lib/utils";
import type { VideoProject, VideoClip } from "@/types/editor";

interface Props {
  project: VideoProject;
  onProjectChange: (project: VideoProject) => void;
}

const TARGET_DURATIONS = [
  { value: 15,  label: "15s", desc: "TikTok hook" },
  { value: 30,  label: "30s", desc: "Reels" },
  { value: 60,  label: "60s", desc: "YouTube Short" },
  { value: 90,  label: "90s", desc: "Extended" },
];

const GOALS = [
  { id: "viral",       label: "Go Viral",    icon: "🔥", desc: "Hooks, energy, shareability" },
  { id: "informative", label: "Informative", icon: "💡", desc: "Key insights & takeaways" },
  { id: "emotional",   label: "Emotional",   icon: "🥹", desc: "Story & inspiration" },
  { id: "funny",       label: "Funny",       icon: "😂", desc: "Humor & personality" },
];

interface AIResult {
  selectedSegments: { id: string; startTime: number; endTime: number; reason: string }[];
  title: string;
  description: string;
  estimatedDuration: number;
}

export default function AutoEditPanel({ project, onProjectChange }: Props) {
  const [targetDuration, setTargetDuration] = useState(30);
  const [goal, setGoal] = useState("viral");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AIResult | null>(null);
  const [applied, setApplied] = useState(false);

  const clip = project.clips[0];
  const hasCaptions = project.captions.length > 0;

  const runAutoEdit = useCallback(async () => {
    if (!hasCaptions) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setApplied(false);

    try {
      const res = await fetch("/api/auto-edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          segments: project.captions.map((c) => ({
            id: c.id,
            text: c.text,
            startTime: c.startTime,
            endTime: c.endTime,
          })),
          totalDuration: clip.duration,
          targetDuration,
          goal,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Auto-edit failed");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [project.captions, clip.duration, targetDuration, goal, hasCaptions]);

  const applyHighlightReel = useCallback(() => {
    if (!result) return;

    // Build new clips from selected segments
    const newClips: VideoClip[] = result.selectedSegments.map((seg, i) => ({
      ...clip,
      id: generateId(),
      name: `Segment ${i + 1}`,
      trimStart: seg.startTime,
      trimEnd: seg.endTime,
    }));

    // Filter captions to only those within selected segments
    const newCaptions = project.captions.filter((c) =>
      result.selectedSegments.some(
        (seg) => c.startTime >= seg.startTime && c.endTime <= seg.endTime + 0.1
      )
    );

    onProjectChange({
      ...project,
      name: result.title || project.name,
      clips: newClips,
      captions: newCaptions,
      updatedAt: new Date(),
    });

    setApplied(true);
  }, [result, clip, project, onProjectChange]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <span className="text-xl">✨</span>
        <div>
          <p className="text-sm font-semibold text-[#F9FAFB]">AI Auto-Edit</p>
          <p className="text-xs text-[#6B7280]">Claude picks your best moments</p>
        </div>
      </div>

      {/* Requires captions warning */}
      {!hasCaptions && (
        <div className="p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/30">
          <p className="text-xs text-yellow-400 font-medium mb-1">⚠️ Captions required</p>
          <p className="text-xs text-[#6B7280]">
            Generate captions first in the Captions tab — AI uses the transcript to find your best moments.
          </p>
        </div>
      )}

      {/* Target duration */}
      <div>
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-2">Target Length</p>
        <div className="grid grid-cols-4 gap-1.5">
          {TARGET_DURATIONS.map((d) => (
            <button
              key={d.value}
              onClick={() => setTargetDuration(d.value)}
              className={`flex flex-col items-center gap-0.5 p-2 rounded-xl border text-xs transition-all ${
                targetDuration === d.value
                  ? "border-[#7C3AED] bg-[#7C3AED]/20 text-[#A78BFA]"
                  : "border-[#2A2A2A] bg-[#1A1A1A] text-[#6B7280] hover:border-[#6B7280]"
              }`}
            >
              <span className="font-bold">{d.label}</span>
              <span className="text-[9px] opacity-70">{d.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Goal */}
      <div>
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-2">Optimise For</p>
        <div className="grid grid-cols-2 gap-1.5">
          {GOALS.map((g) => (
            <button
              key={g.id}
              onClick={() => setGoal(g.id)}
              className={`flex items-start gap-2 p-2.5 rounded-xl border text-left transition-all ${
                goal === g.id
                  ? "border-[#7C3AED] bg-[#7C3AED]/20"
                  : "border-[#2A2A2A] bg-[#1A1A1A] hover:border-[#6B7280]"
              }`}
            >
              <span className="text-base mt-0.5">{g.icon}</span>
              <div>
                <p className={`text-xs font-medium ${goal === g.id ? "text-[#A78BFA]" : "text-[#F9FAFB]"}`}>
                  {g.label}
                </p>
                <p className="text-[10px] text-[#6B7280]">{g.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Run button */}
      <button
        onClick={runAutoEdit}
        disabled={loading || !hasCaptions}
        className="px-4 py-2.5 rounded-lg text-sm font-semibold klyps-gradient text-white hover:opacity-90 transition-opacity disabled:opacity-40 flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            Claude is editing...
          </>
        ) : (
          "✨ Generate Highlight Reel"
        )}
      </button>

      {error && (
        <div className="text-xs text-red-400 bg-red-400/10 px-3 py-2 rounded-lg">
          {error}
          {error.includes("ANTHROPIC_API_KEY") && (
            <p className="mt-1 text-[#6B7280]">
              Add <code className="text-[#A78BFA]">ANTHROPIC_API_KEY</code> to <code>.env.local</code>.
            </p>
          )}
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="flex flex-col gap-3 p-3 rounded-xl bg-[#7C3AED]/10 border border-[#7C3AED]/30">
          <div>
            <p className="text-sm font-semibold text-[#A78BFA]">{result.title}</p>
            <p className="text-xs text-[#6B7280] mt-0.5">{result.description}</p>
            <p className="text-xs text-[#F9FAFB] mt-1">
              ⏱ {result.estimatedDuration.toFixed(0)}s · {result.selectedSegments.length} segments selected
            </p>
          </div>

          {/* Segment list */}
          <div className="flex flex-col gap-1 max-h-40 overflow-y-auto">
            {result.selectedSegments.map((seg, i) => (
              <div
                key={seg.id}
                className="flex items-start gap-2 p-2 rounded-lg bg-[#0F0F0F] border border-[#2A2A2A]"
              >
                <span className="text-[10px] text-[#7C3AED] font-bold shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-[#F9FAFB] tabular-nums">
                    {formatDuration(seg.startTime)} → {formatDuration(seg.endTime)}
                  </p>
                  <p className="text-[10px] text-[#6B7280] truncate">{seg.reason}</p>
                </div>
              </div>
            ))}
          </div>

          {applied ? (
            <p className="text-xs text-green-400 text-center">✅ Applied to timeline!</p>
          ) : (
            <button
              onClick={applyHighlightReel}
              className="w-full py-2 rounded-lg text-sm font-medium bg-[#7C3AED] text-white hover:bg-[#6D28D9] transition-colors"
            >
              Apply to Timeline
            </button>
          )}
        </div>
      )}

      <div className="p-3 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A]">
        <p className="text-xs text-[#6B7280] font-medium mb-1">How it works</p>
        <ol className="text-xs text-[#6B7280] flex flex-col gap-1 list-decimal list-inside">
          <li>Generate captions (Captions tab)</li>
          <li>Choose target length & goal</li>
          <li>Claude reads the transcript & picks the best moments</li>
          <li>Apply — your timeline is rebuilt instantly</li>
        </ol>
      </div>
    </div>
  );
}
