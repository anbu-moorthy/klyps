"use client";

import { useState, useRef, useCallback } from "react";
import { generateId } from "@/lib/utils";
import type { VideoProject, VideoClip } from "@/types/editor";

interface Props {
  project: VideoProject;
  onProjectChange: (p: VideoProject) => void;
}

interface FoundClip {
  rank: number;
  title: string;
  startTime: number;
  endTime: number;
  hook: string;
  reason: string;
  viralScore: number;
}

const NUM_CLIPS_OPTIONS = [3, 5, 7, 10];
const CLIP_DURATIONS = [
  { value: 30,  label: "30s",  desc: "TikTok" },
  { value: 60,  label: "60s",  desc: "Reels" },
  { value: 90,  label: "90s",  desc: "Short" },
  { value: 120, label: "2min", desc: "Extended" },
];
const PLATFORMS = [
  { id: "tiktok",  label: "TikTok",  emoji: "🎵" },
  { id: "reels",   label: "Reels",   emoji: "📸" },
  { id: "youtube", label: "Shorts",  emoji: "▶️" },
];

export default function PodcastClipsPanel({ project, onProjectChange }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [numClips, setNumClips] = useState(5);
  const [clipDuration, setClipDuration] = useState(60);
  const [platform, setPlatform] = useState("tiktok");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clips, setClips] = useState<FoundClip[]>([]);
  const [appliedRanks, setAppliedRanks] = useState<Set<number>>(new Set());
  const [sourceFile, setSourceFile] = useState<File | null>(null);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setUploadedFile(file);
  }, []);

  const runAnalysis = useCallback(async () => {
    const file = uploadedFile ?? project.clips[0]?.file;
    if (!file) return;

    setLoading(true);
    setError(null);
    setClips([]);
    setAppliedRanks(new Set());
    setSourceFile(file);

    try {
      const formData = new FormData();
      formData.append("video", file);
      formData.append("numClips", String(numClips));
      formData.append("clipDuration", String(clipDuration));
      formData.append("platform", platform);

      const res = await fetch("/api/podcast-clips", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Analysis failed");
      setClips(data.clips ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [uploadedFile, project.clips, numClips, clipDuration, platform]);

  const applyClip = useCallback(async (clip: FoundClip) => {
    const file = sourceFile ?? project.clips[0]?.file;
    if (!file) return;

    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.src = url;
    await new Promise<void>((resolve) => { video.onloadedmetadata = () => resolve(); });

    const newClip: VideoClip = {
      id: generateId(),
      file,
      url,
      name: clip.title,
      duration: video.duration,
      trimStart: clip.startTime,
      trimEnd: clip.endTime,
    };

    onProjectChange({
      ...project,
      clips: [...project.clips, newClip],
      updatedAt: new Date(),
    });
    setAppliedRanks((prev) => new Set(prev).add(clip.rank));
  }, [sourceFile, project, onProjectChange]);

  const applyAllClips = useCallback(async () => {
    const file = sourceFile ?? project.clips[0]?.file;
    if (!file || !clips.length) return;

    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.src = url;
    await new Promise<void>((resolve) => { video.onloadedmetadata = () => resolve(); });

    const newClips: VideoClip[] = clips.map((clip) => ({
      id: generateId(),
      file,
      url,
      name: clip.title,
      duration: video.duration,
      trimStart: clip.startTime,
      trimEnd: clip.endTime,
    }));

    onProjectChange({ ...project, clips: newClips, updatedAt: new Date() });
    setAppliedRanks(new Set(clips.map((c) => c.rank)));
  }, [sourceFile, clips, project, onProjectChange]);

  const scoreColor = (score: number) =>
    score >= 80 ? "text-green-400" : score >= 60 ? "text-yellow-400" : "text-red-400";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <span className="text-xl">🎙️</span>
        <div>
          <p className="text-sm font-semibold text-[#F9FAFB]">Podcast → Viral Clips</p>
          <p className="text-xs text-[#6B7280]">Claude finds your best moments</p>
        </div>
      </div>

      {/* Upload long-form video */}
      <div>
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-2">Source Video</p>
        {uploadedFile ? (
          <div className="flex items-center gap-2 p-2 rounded-lg bg-[#7C3AED]/10 border border-[#7C3AED]/30">
            <span>🎬</span>
            <span className="text-xs text-[#A78BFA] truncate flex-1">{uploadedFile.name}</span>
            <button onClick={() => setUploadedFile(null)} className="text-[10px] text-[#6B7280] hover:text-red-400">✕</button>
          </div>
        ) : project.clips[0] ? (
          <div className="flex items-center gap-2 p-2 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A]">
            <span>🎬</span>
            <span className="text-xs text-[#6B7280] flex-1">Using: {project.clips[0].name}</span>
            <button
              onClick={() => fileRef.current?.click()}
              className="text-[10px] text-[#A78BFA] hover:underline"
            >
              Upload different
            </button>
          </div>
        ) : (
          <button
            onClick={() => fileRef.current?.click()}
            className="w-full py-2.5 rounded-lg border border-dashed border-[#2A2A2A] text-xs text-[#6B7280] hover:border-[#7C3AED]/50 hover:text-[#A78BFA] transition-colors"
          >
            📤 Upload long-form video (podcast, interview, talk)
          </button>
        )}
        <input ref={fileRef} type="file" accept="video/*,audio/*" className="hidden" onChange={handleFileChange} />
      </div>

      {/* Settings */}
      <div className="flex flex-col gap-3">
        <div>
          <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-1.5">Platform</p>
          <div className="flex gap-1.5">
            {PLATFORMS.map((p) => (
              <button
                key={p.id}
                onClick={() => setPlatform(p.id)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  platform === p.id
                    ? "bg-[#7C3AED]/20 text-[#A78BFA] border border-[#7C3AED]/40"
                    : "bg-[#1A1A1A] text-[#6B7280] border border-[#2A2A2A] hover:border-[#6B7280]"
                }`}
              >
                {p.emoji} {p.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-1.5">Clip Length</p>
          <div className="grid grid-cols-4 gap-1">
            {CLIP_DURATIONS.map((d) => (
              <button
                key={d.value}
                onClick={() => setClipDuration(d.value)}
                className={`flex flex-col items-center py-1.5 rounded-lg text-xs transition-colors border ${
                  clipDuration === d.value
                    ? "bg-[#7C3AED]/20 text-[#A78BFA] border-[#7C3AED]/40"
                    : "bg-[#1A1A1A] text-[#6B7280] border-[#2A2A2A] hover:border-[#6B7280]"
                }`}
              >
                <span className="font-bold">{d.label}</span>
                <span className="text-[9px] opacity-70">{d.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-1.5">Find top</p>
          <div className="flex gap-1.5">
            {NUM_CLIPS_OPTIONS.map((n) => (
              <button
                key={n}
                onClick={() => setNumClips(n)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                  numClips === n
                    ? "bg-[#7C3AED]/20 text-[#A78BFA] border-[#7C3AED]/40"
                    : "bg-[#1A1A1A] text-[#6B7280] border-[#2A2A2A] hover:border-[#6B7280]"
                }`}
              >
                {n} clips
              </button>
            ))}
          </div>
        </div>
      </div>

      <button
        onClick={runAnalysis}
        disabled={loading || (!uploadedFile && !project.clips[0])}
        className="w-full py-2.5 rounded-lg text-sm font-semibold klyps-gradient text-white hover:opacity-90 transition-opacity disabled:opacity-40 flex items-center justify-center gap-2"
      >
        {loading ? (
          <><span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Analysing...</>
        ) : "🎙️ Find Viral Clips"}
      </button>

      {error && <p className="text-xs text-red-400 bg-red-400/10 px-3 py-2 rounded-lg">{error}</p>}

      {/* Results */}
      {clips.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#F9FAFB]">Found {clips.length} clips</p>
            <button
              onClick={applyAllClips}
              className="text-[10px] text-[#A78BFA] hover:underline"
            >
              Apply all to timeline
            </button>
          </div>
          {clips.map((clip) => (
            <div key={clip.rank} className="rounded-xl bg-[#1A1A1A] border border-[#2A2A2A] overflow-hidden">
              <div className="px-3 py-2 border-b border-[#2A2A2A] flex items-center gap-2">
                <span className="text-[10px] font-bold text-[#7C3AED] w-4">#{clip.rank}</span>
                <span className="text-xs font-medium text-[#F9FAFB] flex-1 truncate">{clip.title}</span>
                <span className={`text-xs font-bold ${scoreColor(clip.viralScore)}`}>{clip.viralScore}</span>
              </div>
              <div className="px-3 py-2 flex flex-col gap-1">
                <p className="text-[10px] text-[#6B7280] tabular-nums">
                  {clip.startTime.toFixed(1)}s → {clip.endTime.toFixed(1)}s
                  <span className="ml-2">({(clip.endTime - clip.startTime).toFixed(0)}s)</span>
                </p>
                <p className="text-[10px] text-[#A78BFA] italic">"{clip.hook}"</p>
                <p className="text-[10px] text-[#6B7280]">{clip.reason}</p>
                <button
                  onClick={() => applyClip(clip)}
                  disabled={appliedRanks.has(clip.rank)}
                  className={`mt-1 w-full py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    appliedRanks.has(clip.rank)
                      ? "bg-green-500/20 text-green-400 border border-green-500/40"
                      : "klyps-gradient text-white hover:opacity-90"
                  }`}
                >
                  {appliedRanks.has(clip.rank) ? "✓ Added to timeline" : "Add to Timeline"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
