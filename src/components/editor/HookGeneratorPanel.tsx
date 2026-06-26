"use client";

import { useState, useCallback } from "react";
import { generateId } from "@/lib/utils";
import type { VideoProject, TextOverlay } from "@/types/editor";

interface Props {
  project: VideoProject;
  onProjectChange: (project: VideoProject) => void;
}

const GOALS = [
  { id: "viral",       label: "Go Viral",    icon: "🔥" },
  { id: "educate",     label: "Educate",     icon: "💡" },
  { id: "inspire",     label: "Inspire",     icon: "🚀" },
  { id: "entertain",   label: "Entertain",   icon: "😂" },
];

interface Hook {
  text: string;
  type: string;
  emoji: string;
}

interface HookResult {
  hooks: Hook[];
  captions: string[];
  hashtags: string[];
  cta: string;
}

const HOOK_TYPE_COLORS: Record<string, string> = {
  question:  "text-[#60A5FA]",
  claim:     "text-[#F87171]",
  story:     "text-[#34D399]",
  number:    "text-[#FCD34D]",
  challenge: "text-[#A78BFA]",
};

export default function HookGeneratorPanel({ project, onProjectChange }: Props) {
  const [goal, setGoal] = useState("viral");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<HookResult | null>(null);
  const [selectedHook, setSelectedHook] = useState<number | null>(null);
  const [copiedCaption, setCopiedCaption] = useState<number | null>(null);
  const [copiedHashtags, setCopiedHashtags] = useState(false);
  const [activeSection, setActiveSection] = useState<"hooks" | "captions" | "hashtags">("hooks");

  const clip = project.clips[0];
  const hasCaptions = project.captions.length > 0;
  const transcript = project.captions.map((c) => c.text).join(" ");

  const generate = useCallback(async () => {
    if (!hasCaptions) return;
    setLoading(true);
    setError(null);
    setResult(null);
    setSelectedHook(null);

    try {
      const res = await fetch("/api/hook-generator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript,
          platform: project.targetPlatform,
          videoDuration: clip.duration,
          goal,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Hook generation failed");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [hasCaptions, transcript, project.targetPlatform, clip.duration, goal]);

  const applyHookAsOverlay = useCallback(
    (hook: Hook) => {
      const overlay: TextOverlay = {
        id: generateId(),
        text: `${hook.emoji} ${hook.text}`,
        x: 5,
        y: 10,
        fontSize: 28,
        color: "#FFFFFF",
        fontWeight: "bold",
        startTime: 0,
        endTime: 3,
      };
      onProjectChange({
        ...project,
        textOverlays: [overlay, ...project.textOverlays],
        updatedAt: new Date(),
      });
    },
    [project, onProjectChange]
  );

  const copyToClipboard = useCallback(async (text: string, type: "caption" | "hashtags", idx?: number) => {
    await navigator.clipboard.writeText(text);
    if (type === "caption" && idx !== undefined) {
      setCopiedCaption(idx);
      setTimeout(() => setCopiedCaption(null), 2000);
    } else {
      setCopiedHashtags(true);
      setTimeout(() => setCopiedHashtags(false), 2000);
    }
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <span className="text-xl">🎯</span>
        <div>
          <p className="text-sm font-semibold text-[#F9FAFB]">Hook Generator</p>
          <p className="text-xs text-[#6B7280]">Claude writes your first 3 seconds</p>
        </div>
      </div>

      {!hasCaptions && (
        <div className="p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/30">
          <p className="text-xs text-yellow-400 font-medium mb-1">⚠️ Captions required</p>
          <p className="text-xs text-[#6B7280]">Generate captions first so Claude can read your video content.</p>
        </div>
      )}

      {/* Goal selector */}
      <div>
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-2">Goal</p>
        <div className="grid grid-cols-2 gap-1.5">
          {GOALS.map((g) => (
            <button
              key={g.id}
              onClick={() => setGoal(g.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs transition-all ${
                goal === g.id
                  ? "border-[#7C3AED] bg-[#7C3AED]/20 text-[#A78BFA]"
                  : "border-[#2A2A2A] bg-[#1A1A1A] text-[#6B7280] hover:border-[#6B7280]"
              }`}
            >
              <span>{g.icon}</span>
              <span className="font-medium">{g.label}</span>
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={generate}
        disabled={loading || !hasCaptions}
        className="px-4 py-2.5 rounded-lg text-sm font-semibold klyps-gradient text-white hover:opacity-90 transition-opacity disabled:opacity-40 flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            Generating hooks...
          </>
        ) : (
          "🎯 Generate Hooks & Captions"
        )}
      </button>

      {error && (
        <div className="text-xs text-red-400 bg-red-400/10 px-3 py-2 rounded-lg">
          {error}
          {error.includes("ANTHROPIC_API_KEY") && (
            <p className="mt-1 text-[#6B7280]">Add <code className="text-[#A78BFA]">ANTHROPIC_API_KEY</code> to <code>.env.local</code>.</p>
          )}
        </div>
      )}

      {result && (
        <div className="flex flex-col gap-3">
          {/* Sub-tabs */}
          <div className="flex border-b border-[#2A2A2A]">
            {(["hooks", "captions", "hashtags"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setActiveSection(t)}
                className={`flex-1 py-2 text-xs font-medium capitalize transition-colors ${
                  activeSection === t
                    ? "text-[#A78BFA] border-b-2 border-[#7C3AED]"
                    : "text-[#6B7280] hover:text-white"
                }`}
              >
                {t}
                {t === "hooks" && <span className="ml-1 opacity-60">({result.hooks.length})</span>}
              </button>
            ))}
          </div>

          {/* Hooks */}
          {activeSection === "hooks" && (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-[#6B7280]">Tap a hook to add it as a text overlay on the first 3s.</p>
              {result.hooks.map((hook, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    selectedHook === i
                      ? "border-[#7C3AED] bg-[#7C3AED]/20"
                      : "border-[#2A2A2A] bg-[#1A1A1A] hover:border-[#6B7280]"
                  }`}
                  onClick={() => setSelectedHook(i)}
                >
                  <div className="flex items-start gap-2">
                    <span className="text-lg shrink-0">{hook.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#F9FAFB] leading-snug">{hook.text}</p>
                      <span className={`text-[10px] font-medium uppercase tracking-wider ${HOOK_TYPE_COLORS[hook.type] ?? "text-[#6B7280]"}`}>
                        {hook.type}
                      </span>
                    </div>
                  </div>
                  {selectedHook === i && (
                    <button
                      onClick={(e) => { e.stopPropagation(); applyHookAsOverlay(hook); }}
                      className="mt-2 w-full py-1.5 rounded-lg text-xs font-semibold klyps-gradient text-white hover:opacity-90 transition-opacity"
                    >
                      + Add to Video (0–3s)
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Captions */}
          {activeSection === "captions" && (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-[#6B7280]">Ready-to-post captions. Click to copy.</p>
              {result.captions.map((caption, i) => (
                <button
                  key={i}
                  onClick={() => copyToClipboard(caption, "caption", i)}
                  className="p-3 rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] hover:border-[#6B7280] text-left text-xs text-[#F9FAFB] leading-relaxed transition-colors relative group"
                >
                  {caption}
                  <span className="absolute top-2 right-2 text-[10px] text-[#6B7280] opacity-0 group-hover:opacity-100 transition-opacity">
                    {copiedCaption === i ? "✅ Copied!" : "Copy"}
                  </span>
                </button>
              ))}

              {result.cta && (
                <div className="p-3 rounded-xl bg-[#7C3AED]/10 border border-[#7C3AED]/30">
                  <p className="text-[10px] text-[#A78BFA] font-medium uppercase tracking-wider mb-1">Call to Action</p>
                  <p className="text-xs text-[#F9FAFB]">{result.cta}</p>
                </div>
              )}
            </div>
          )}

          {/* Hashtags */}
          {activeSection === "hashtags" && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-1.5">
                {result.hashtags.map((tag, i) => (
                  <span
                    key={i}
                    className="px-2 py-1 rounded-full text-xs bg-[#7C3AED]/20 text-[#A78BFA] border border-[#7C3AED]/30"
                  >
                    #{tag.replace(/^#/, "")}
                  </span>
                ))}
              </div>
              <button
                onClick={() => copyToClipboard(result.hashtags.map((t) => `#${t.replace(/^#/, "")}`).join(" "), "hashtags")}
                className="w-full py-2 rounded-lg text-xs font-medium border border-[#2A2A2A] text-[#6B7280] hover:text-white hover:border-[#6B7280] transition-colors"
              >
                {copiedHashtags ? "✅ Copied!" : "📋 Copy all hashtags"}
              </button>
            </div>
          )}
        </div>
      )}

      <div className="p-3 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A]">
        <p className="text-xs text-[#6B7280] font-medium mb-1">What you get</p>
        <ul className="text-xs text-[#6B7280] flex flex-col gap-0.5">
          <li>🎯 5 hook variations (question, claim, story, number, challenge)</li>
          <li>📝 3 ready-to-post captions</li>
          <li>🏷️ 15 relevant hashtags</li>
          <li>📣 1 call-to-action</li>
        </ul>
      </div>
    </div>
  );
}
