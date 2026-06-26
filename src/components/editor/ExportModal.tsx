"use client";

import { useState, useCallback } from "react";
import { exportVideo, downloadBlob } from "@/lib/ffmpeg/exportVideo";
import type { ExportProgress } from "@/lib/ffmpeg/exportVideo";
import type { VideoProject, ExportOptions, WatermarkOptions } from "@/types/editor";
import type { ColorAdjustments } from "@/lib/filters";

interface Props {
  project: VideoProject;
  adjustments: ColorAdjustments;
  filterStyle: string;
  onClose: () => void;
}

const RESOLUTIONS: { id: ExportOptions["resolution"]; label: string; badge?: string; pro?: boolean }[] = [
  { id: "720p",  label: "720p HD",  badge: "Free" },
  { id: "1080p", label: "1080p FHD", badge: "Pro", pro: true },
  { id: "4k",    label: "4K UHD",   badge: "Pro", pro: true },
];

const FORMATS: { id: ExportOptions["format"]; label: string; desc: string }[] = [
  { id: "mp4",  label: "MP4",  desc: "Best compatibility" },
  { id: "webm", label: "WebM", desc: "Smaller file size" },
];

const PLATFORM_LABELS: Record<string, string> = {
  tiktok: "TikTok",
  reels: "Instagram Reels",
  youtube: "YouTube Shorts",
  custom: "Custom",
};

const PLATFORM_TIPS: Record<string, string> = {
  tiktok:  "TikTok recommends 9:16 · 1080p · MP4",
  reels:   "Reels recommends 9:16 or 1:1 · 1080p · MP4",
  youtube: "YouTube Shorts recommends 9:16 · 1080p · MP4",
  custom:  "Choose any resolution and format",
};

const SHARE_LINKS: Record<string, { label: string; emoji: string; url: string }> = {
  tiktok:  { label: "Upload to TikTok",    emoji: "🎵", url: "https://www.tiktok.com/upload" },
  reels:   { label: "Upload to Instagram", emoji: "📸", url: "https://www.instagram.com/" },
  youtube: { label: "Upload to YouTube",   emoji: "▶️", url: "https://studio.youtube.com/" },
  custom:  { label: "Upload anywhere",     emoji: "🌐", url: "" },
};

const WM_POSITIONS: { id: WatermarkOptions["position"]; label: string }[] = [
  { id: "top-left",     label: "↖ Top Left" },
  { id: "top-right",    label: "↗ Top Right" },
  { id: "bottom-left",  label: "↙ Bot Left" },
  { id: "bottom-right", label: "↘ Bot Right" },
];

export default function ExportModal({ project, adjustments, filterStyle, onClose }: Props) {
  const [resolution, setResolution] = useState<ExportOptions["resolution"]>("720p");
  const [format, setFormat] = useState<ExportOptions["format"]>("mp4");
  const [includeWatermark] = useState(true);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportedBlob, setExportedBlob] = useState<Blob | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);

  // Brand kit
  const [wmText, setWmText] = useState("Klyps");
  const [wmColor, setWmColor] = useState<WatermarkOptions["color"]>("white");
  const [wmPosition, setWmPosition] = useState<WatermarkOptions["position"]>("top-left");

  const clip = project.clips[0];
  const trimmedDuration = (clip.trimEnd - clip.trimStart).toFixed(1);
  const isPro = resolution !== "720p";

  const shareLink = SHARE_LINKS[project.targetPlatform] ?? SHARE_LINKS.custom;

  const captionText = project.captions.map((c) => c.text).join(" ");
  const hashtags = project.targetPlatform === "tiktok"
    ? "#fyp #viral #foryoupage"
    : project.targetPlatform === "reels"
    ? "#reels #viral #explore"
    : project.targetPlatform === "youtube"
    ? "#shorts #viral #youtube"
    : "#viral";

  const handleExport = useCallback(async () => {
    setError(null);
    setExportedBlob(null);
    try {
      const options: ExportOptions = {
        resolution,
        format,
        includeWatermark,
        platform: project.targetPlatform,
        watermark: { text: wmText || "Klyps", color: wmColor, position: wmPosition },
      };
      const blob = await exportVideo(project, options, adjustments, filterStyle, setProgress);
      const filename = `${project.name.replace(/\s+/g, "_")}_klyps_${resolution}.${format}`;
      downloadBlob(blob, filename);
      setExportedBlob(blob);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed. Please try again.");
      setProgress(null);
    }
  }, [project, resolution, format, includeWatermark, wmText, wmColor, wmPosition, adjustments, filterStyle]);

  const handleCopyCaption = useCallback(async () => {
    const text = captionText ? `${captionText}\n\n${hashtags}` : hashtags;
    await navigator.clipboard.writeText(text);
    setCopiedCaption(true);
    setTimeout(() => setCopiedCaption(false), 2000);
  }, [captionText, hashtags]);

  const isExporting = progress !== null && progress.stage !== "done" && progress.stage !== "error";
  const isDone = progress?.stage === "done";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-2xl w-full max-w-md mx-4 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2A2A2A] shrink-0">
          <h2 className="font-semibold text-[#F9FAFB]">Export Video</h2>
          <button
            onClick={onClose}
            disabled={isExporting}
            className="text-[#6B7280] hover:text-white transition-colors disabled:opacity-30"
          >
            ✕
          </button>
        </div>

        <div className="px-6 py-5 flex flex-col gap-5 overflow-y-auto">
          {/* Project summary */}
          <div className="flex items-center gap-3 p-3 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A]">
            <div className="w-10 h-10 rounded-lg klyps-gradient flex items-center justify-center text-xl shrink-0">
              🎬
            </div>
            <div>
              <p className="text-sm font-medium text-[#F9FAFB]">{project.name}</p>
              <p className="text-xs text-[#6B7280]">
                {trimmedDuration}s · {PLATFORM_LABELS[project.targetPlatform]} · {project.aspectRatio}
                {project.textOverlays.length > 0 && ` · ${project.textOverlays.length} overlay${project.textOverlays.length > 1 ? "s" : ""}`}
              </p>
            </div>
          </div>

          {/* Platform tip */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#7C3AED]/10 border border-[#7C3AED]/20">
            <span className="text-sm">💡</span>
            <p className="text-[10px] text-[#A78BFA]">{PLATFORM_TIPS[project.targetPlatform]}</p>
          </div>

          {/* Resolution */}
          <div>
            <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-2">Resolution</p>
            <div className="grid grid-cols-3 gap-2">
              {RESOLUTIONS.map((r) => (
                <button
                  key={r.id}
                  onClick={() => !r.pro && setResolution(r.id)}
                  disabled={isExporting || r.pro}
                  className={`relative flex flex-col items-center gap-1 p-3 rounded-xl border transition-all ${
                    resolution === r.id
                      ? "border-[#7C3AED] bg-[#7C3AED]/20"
                      : r.pro
                      ? "border-[#2A2A2A] bg-[#0F0F0F] opacity-50 cursor-not-allowed"
                      : "border-[#2A2A2A] bg-[#0F0F0F] hover:border-[#6B7280]"
                  }`}
                >
                  <span className={`text-sm font-semibold ${resolution === r.id ? "text-[#A78BFA]" : "text-[#F9FAFB]"}`}>
                    {r.label}
                  </span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                    r.pro
                      ? "bg-[#7C3AED]/20 text-[#A78BFA]"
                      : "bg-green-500/20 text-green-400"
                  }`}>
                    {r.badge}
                  </span>
                </button>
              ))}
            </div>
            {isPro && (
              <p className="text-xs text-[#A78BFA] mt-2">
                ✨ <a href="#pricing" className="underline">Upgrade to Pro</a> to unlock 1080p & 4K exports.
              </p>
            )}
          </div>

          {/* Format */}
          <div>
            <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-2">Format</p>
            <div className="grid grid-cols-2 gap-2">
              {FORMATS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => !isExporting && setFormat(f.id)}
                  disabled={isExporting}
                  className={`flex flex-col items-start gap-0.5 p-3 rounded-xl border transition-all ${
                    format === f.id
                      ? "border-[#7C3AED] bg-[#7C3AED]/20"
                      : "border-[#2A2A2A] bg-[#0F0F0F] hover:border-[#6B7280]"
                  }`}
                >
                  <span className={`text-sm font-semibold ${format === f.id ? "text-[#A78BFA]" : "text-[#F9FAFB]"}`}>
                    {f.label}
                  </span>
                  <span className="text-[10px] text-[#6B7280]">{f.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Brand Kit */}
          <div className="rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] overflow-hidden">
            <div className="px-3 py-2 border-b border-[#2A2A2A] flex items-center gap-2">
              <span className="text-sm">🏷️</span>
              <p className="text-xs font-medium text-[#F9FAFB]">Brand Kit</p>
              <span className="text-[10px] text-[#6B7280] ml-auto">Watermark customization</span>
            </div>
            <div className="p-3 flex flex-col gap-3">
              {/* Watermark text */}
              <div className="flex items-center gap-2">
                <label className="text-[10px] text-[#6B7280] w-16 shrink-0">Text</label>
                <input
                  type="text"
                  value={wmText}
                  onChange={(e) => setWmText(e.target.value)}
                  placeholder="Your brand name"
                  maxLength={30}
                  disabled={isExporting}
                  className="flex-1 px-2 py-1 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A] text-xs text-[#F9FAFB] placeholder:text-[#3A3A3A] focus:outline-none focus:border-[#7C3AED]/50 disabled:opacity-50"
                />
              </div>
              {/* Color */}
              <div className="flex items-center gap-2">
                <label className="text-[10px] text-[#6B7280] w-16 shrink-0">Color</label>
                <div className="flex gap-2">
                  {(["white", "black"] as const).map((c) => (
                    <button
                      key={c}
                      onClick={() => setWmColor(c)}
                      disabled={isExporting}
                      className={`px-2 py-1 rounded text-[10px] capitalize transition-colors ${
                        wmColor === c
                          ? "bg-[#7C3AED]/30 text-[#A78BFA] border border-[#7C3AED]/50"
                          : "bg-[#2A2A2A] text-[#6B7280] hover:text-white"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              {/* Position */}
              <div className="flex items-center gap-2">
                <label className="text-[10px] text-[#6B7280] w-16 shrink-0">Position</label>
                <div className="flex flex-wrap gap-1">
                  {WM_POSITIONS.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setWmPosition(p.id)}
                      disabled={isExporting}
                      className={`px-2 py-1 rounded text-[10px] transition-colors ${
                        wmPosition === p.id
                          ? "bg-[#7C3AED]/30 text-[#A78BFA] border border-[#7C3AED]/50"
                          : "bg-[#2A2A2A] text-[#6B7280] hover:text-white"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Free tier notice */}
          <div className="flex items-start gap-2 p-3 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A]">
            <span className="text-sm mt-0.5">ℹ️</span>
            <p className="text-xs text-[#6B7280]">
              Free plan exports include a <span className="text-[#F9FAFB]">watermark</span> (customizable above).{" "}
              <a href="#" className="text-[#A78BFA] hover:underline">Upgrade to Pro</a> to remove it.
            </p>
          </div>

          {/* Progress bar */}
          {progress && (
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-xs">
                <span className="text-[#6B7280]">{progress.message}</span>
                <span className="text-[#F9FAFB] tabular-nums">{progress.percent}%</span>
              </div>
              <div className="h-2 bg-[#2A2A2A] rounded-full overflow-hidden">
                <div
                  className="h-full klyps-gradient rounded-full transition-all duration-300"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
              {isDone && (
                <p className="text-xs text-green-400 text-center">✅ Download started!</p>
              )}
            </div>
          )}

          {/* Share panel — shown after export */}
          {isDone && exportedBlob && (
            <div className="rounded-xl bg-[#0F0F0F] border border-green-500/20 overflow-hidden">
              <div className="px-3 py-2 border-b border-green-500/20 flex items-center gap-2">
                <span className="text-sm">🚀</span>
                <p className="text-xs font-medium text-green-400">Ready to publish</p>
              </div>
              <div className="p-3 flex flex-col gap-2">
                {/* Platform upload link */}
                {shareLink.url && (
                  <a
                    href={shareLink.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A] hover:border-[#7C3AED]/50 transition-colors"
                  >
                    <span className="text-base">{shareLink.emoji}</span>
                    <span className="text-xs text-[#F9FAFB] flex-1">{shareLink.label}</span>
                    <span className="text-[10px] text-[#6B7280]">↗</span>
                  </a>
                )}

                {/* Copy caption + hashtags */}
                <button
                  onClick={handleCopyCaption}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A] hover:border-[#7C3AED]/50 transition-colors w-full text-left"
                >
                  <span className="text-base">{copiedCaption ? "✅" : "📋"}</span>
                  <div className="flex-1">
                    <p className="text-xs text-[#F9FAFB]">
                      {copiedCaption ? "Copied!" : "Copy caption & hashtags"}
                    </p>
                    {!copiedCaption && (
                      <p className="text-[10px] text-[#6B7280] truncate">{hashtags}</p>
                    )}
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <p className="text-xs text-red-400 bg-red-400/10 px-3 py-2 rounded-lg">{error}</p>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 pb-5 flex gap-3 shrink-0 border-t border-[#2A2A2A] pt-4">
          <button
            onClick={onClose}
            disabled={isExporting}
            className="flex-1 py-2.5 rounded-full text-sm font-medium border border-[#2A2A2A] text-[#6B7280] hover:text-white hover:border-[#6B7280] transition-colors disabled:opacity-30"
          >
            {isDone ? "Close" : "Cancel"}
          </button>
          <button
            onClick={handleExport}
            disabled={isExporting || isDone}
            className="flex-2 flex-1 py-2.5 rounded-full text-sm font-semibold klyps-gradient text-white hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isExporting ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Exporting...
              </>
            ) : isDone ? (
              "✅ Done"
            ) : (
              "⬇️ Export & Download"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
