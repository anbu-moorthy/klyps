"use client";

import type { VideoProject, TransitionEffect, ClipTransition } from "@/types/editor";

interface Props {
  project: VideoProject;
  onProjectChange: (p: VideoProject) => void;
}

const TRANSITIONS: { id: TransitionEffect; label: string; emoji: string; desc: string }[] = [
  { id: "none",       label: "None",       emoji: "—",  desc: "Hard cut" },
  { id: "fade",       label: "Fade",       emoji: "🌅", desc: "Fade to black" },
  { id: "wipe-left",  label: "Wipe Left",  emoji: "⬅️", desc: "Wipe from right to left" },
  { id: "wipe-right", label: "Wipe Right", emoji: "➡️", desc: "Wipe from left to right" },
  { id: "slide-left", label: "Slide Left", emoji: "↩️", desc: "Slide out to left" },
  { id: "zoom",       label: "Zoom",       emoji: "🔍", desc: "Zoom in transition" },
];

const DURATIONS = [0.3, 0.5, 0.75, 1.0, 1.5];

const XFADE_MAP: Record<TransitionEffect, string> = {
  none:          "fade",
  fade:          "fade",
  "wipe-left":   "wiperight",
  "wipe-right":  "wipeleft",
  "slide-left":  "slideleft",
  "slide-right": "slideright",
  zoom:          "zoom",
};

export { XFADE_MAP };

export default function TransitionsPanel({ project, onProjectChange }: Props) {
  const clips = project.clips;
  const transitions = project.transitions ?? [];

  if (clips.length < 2) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">Transitions</p>
        <div className="p-3 rounded-xl bg-[#1A1A1A] border border-[#2A2A2A]">
          <p className="text-xs text-[#6B7280]">Add at least 2 clips to the timeline to set transitions between them.</p>
        </div>
      </div>
    );
  }

  function getTransition(clipId: string): ClipTransition {
    return transitions.find((t) => t.afterClipId === clipId) ?? {
      afterClipId: clipId,
      effect: "none",
      duration: 0.5,
    };
  }

  function setTransition(clipId: string, patch: Partial<ClipTransition>) {
    const existing = transitions.find((t) => t.afterClipId === clipId);
    const updated: ClipTransition = { ...getTransition(clipId), ...patch };
    const next = existing
      ? transitions.map((t) => (t.afterClipId === clipId ? updated : t))
      : [...transitions, updated];
    onProjectChange({ ...project, transitions: next, updatedAt: new Date() });
  }

  // Apply same transition to all gaps
  function applyAll(effect: TransitionEffect, duration: number) {
    const next: ClipTransition[] = clips.slice(0, -1).map((c) => ({
      afterClipId: c.id,
      effect,
      duration,
    }));
    onProjectChange({ ...project, transitions: next, updatedAt: new Date() });
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">Transitions</p>

      {/* Apply to all */}
      <div className="p-3 rounded-xl bg-[#1A1A1A] border border-[#2A2A2A] flex flex-col gap-2">
        <p className="text-xs font-medium text-[#F9FAFB]">Apply to all gaps</p>
        <div className="flex flex-wrap gap-1">
          {TRANSITIONS.map((t) => (
            <button
              key={t.id}
              onClick={() => applyAll(t.id, 0.5)}
              className="px-2 py-1 rounded text-[10px] bg-[#2A2A2A] text-[#6B7280] hover:text-white hover:bg-[#7C3AED]/30 transition-colors"
            >
              {t.emoji} {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Per-gap controls */}
      <div className="flex flex-col gap-3">
        {clips.slice(0, -1).map((clip, i) => {
          const nextClip = clips[i + 1];
          const trans = getTransition(clip.id);
          return (
            <div key={clip.id} className="rounded-xl bg-[#1A1A1A] border border-[#2A2A2A] overflow-hidden">
              <div className="px-3 py-2 border-b border-[#2A2A2A] flex items-center gap-2">
                <span className="text-[10px] text-[#6B7280]">
                  Clip {i + 1} → Clip {i + 2}
                </span>
                <span className="text-[10px] text-[#3A3A3A] truncate flex-1">
                  {clip.name} ↗ {nextClip.name}
                </span>
              </div>
              <div className="p-3 flex flex-col gap-2">
                {/* Effect picker */}
                <div className="flex flex-wrap gap-1">
                  {TRANSITIONS.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setTransition(clip.id, { effect: t.id })}
                      title={t.desc}
                      className={`px-2 py-1 rounded text-[10px] transition-colors ${
                        trans.effect === t.id
                          ? "bg-[#7C3AED]/30 text-[#A78BFA] border border-[#7C3AED]/50"
                          : "bg-[#2A2A2A] text-[#6B7280] hover:text-white"
                      }`}
                    >
                      {t.emoji} {t.label}
                    </button>
                  ))}
                </div>
                {/* Duration picker */}
                {trans.effect !== "none" && (
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-[#6B7280]">Duration:</span>
                    <div className="flex gap-1">
                      {DURATIONS.map((d) => (
                        <button
                          key={d}
                          onClick={() => setTransition(clip.id, { duration: d })}
                          className={`px-1.5 py-0.5 rounded text-[10px] transition-colors ${
                            trans.duration === d
                              ? "bg-[#7C3AED]/30 text-[#A78BFA] border border-[#7C3AED]/50"
                              : "bg-[#2A2A2A] text-[#6B7280] hover:text-white"
                          }`}
                        >
                          {d}s
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[10px] text-[#6B7280]">Transitions are applied during export via FFmpeg xfade filter.</p>
    </div>
  );
}
