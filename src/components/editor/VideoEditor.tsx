"use client";

import { useState, useRef, useCallback, useMemo, useEffect } from "react";
import { generateId } from "@/lib/utils";
import type { VideoClip } from "@/types/editor";
import VideoPlayer from "./VideoPlayer";
import Timeline from "./Timeline";
import OverlayCanvas from "./OverlayCanvas";
import TextOverlayPanel from "./TextOverlayPanel";
import StickerPanel from "./StickerPanel";
import MusicPanel from "./MusicPanel";
import FiltersPanel from "./FiltersPanel";
import ReframePanel from "./ReframePanel";
import ExportModal from "./ExportModal";
import CaptionsPanel from "./CaptionsPanel";
import CaptionRenderer from "./CaptionRenderer";
import AutoEditPanel from "./AutoEditPanel";
import BackgroundPanel from "./BackgroundPanel";
import HookGeneratorPanel from "./HookGeneratorPanel";
import TemplatesPanel from "./TemplatesPanel";
import TransitionsPanel from "./TransitionsPanel";
import VoiceEffectsPanel from "./VoiceEffectsPanel";
import PodcastClipsPanel from "./PodcastClipsPanel";
import ViralScorePanel from "./ViralScorePanel";
import { FILTER_PRESETS } from "@/lib/filters";
import type { TemplateConfig } from "@/types/editor";
import type { BackgroundConfig } from "@/lib/backgroundRemoval";
import { DEFAULT_ADJUSTMENTS, buildFilterStyle } from "@/lib/filters";
import type { ColorAdjustments } from "@/lib/filters";
import type { VideoProject, AspectRatio, Platform, TextOverlay, CaptionSettings } from "@/types/editor";

interface Props {
  project: VideoProject;
  onProjectChange: (project: VideoProject) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

const PLATFORMS: { id: Platform; label: string; ratio: AspectRatio; icon: string }[] = [
  { id: "tiktok", label: "TikTok", ratio: "9:16", icon: "🎵" },
  { id: "reels", label: "Reels", ratio: "1:1", icon: "📸" },
  { id: "youtube", label: "YouTube", ratio: "16:9", icon: "▶️" },
];

const TABS = ["Templates", "Edit", "Trans", "Reframe", "Filters", "Captions", "Text", "Stickers", "Music", "Voice", "BG", "AI"] as const;

const DEFAULT_CAPTION_SETTINGS: CaptionSettings = {
  style: "default",
  position: "bottom",
  fontSize: 24,
  color: "#FFFFFF",
  bgColor: "rgba(0,0,0,0.6)",
  bold: true,
  animation: "word-pop",
};
type Tab = typeof TABS[number];

// ── AI sub-panel (Auto-Edit + Hook Generator) ──────────────────────────────
type AISubTab = "auto-edit" | "hooks" | "podcast" | "score";

function AITabPanel({
  project,
  onProjectChange,
}: {
  project: VideoProject;
  onProjectChange: (p: VideoProject) => void;
}) {
  const [aiTab, setAiTab] = useState<AISubTab>("auto-edit");
  const tabs: { id: AISubTab; label: string }[] = [
    { id: "auto-edit", label: "✨ Edit" },
    { id: "hooks",     label: "🎯 Hooks" },
    { id: "podcast",   label: "🎙️ Clips" },
    { id: "score",     label: "📊 Score" },
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex border-b border-[#2A2A2A] overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setAiTab(t.id)}
            className={`shrink-0 flex-1 py-2 text-xs font-medium transition-colors ${
              aiTab === t.id ? "text-[#A78BFA] border-b-2 border-[#7C3AED]" : "text-[#6B7280] hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {aiTab === "auto-edit" && <AutoEditPanel project={project} onProjectChange={onProjectChange} />}
      {aiTab === "hooks"     && <HookGeneratorPanel project={project} onProjectChange={onProjectChange} />}
      {aiTab === "podcast"   && <PodcastClipsPanel project={project} onProjectChange={onProjectChange} />}
      {aiTab === "score"     && <ViralScorePanel project={project} />}
    </div>
  );
}

const ASPECT_DIMS: Record<AspectRatio, { w: number; h: number }> = {
  "9:16": { w: 9, h: 16 },
  "1:1": { w: 1, h: 1 },
  "16:9": { w: 16, h: 9 },
  "4:5": { w: 4, h: 5 },
};

export default function VideoEditor({
  project,
  onProjectChange,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
}: Props) {
  const [activeTab, setActiveTab] = useState<Tab>("Edit");
  const [activeFilterId, setActiveFilterId] = useState("none");
  const [filterStyle, setFilterStyle] = useState("");
  const [adjustments, setAdjustments] = useState<ColorAdjustments>(DEFAULT_ADJUSTMENTS);
  const [activeTransitionId, setActiveTransitionId] = useState("none");
  const [currentTime, setCurrentTime] = useState(0);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [showExport, setShowExport] = useState(false);
  const [captionSettings, setCaptionSettings] = useState<CaptionSettings>(DEFAULT_CAPTION_SETTINGS);
  const [bgConfig, setBgConfig] = useState<BackgroundConfig | null>(null);
  const [bgMaskedFrame, setBgMaskedFrame] = useState<string | null>(null);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [trimmingSilence, setTrimmingSilence] = useState(false);
  const [activeClipIdx, setActiveClipIdx] = useState(0);
  const seekRef = useRef<((t: number) => void) | null>(null);
  const seekOnLoadRef = useRef<number | null>(null);
  const addClipInputRef = useRef<HTMLInputElement>(null);

  // clamp active index if clips are removed
  const safeActiveIdx = Math.min(activeClipIdx, project.clips.length - 1);
  const activeClip = project.clips[safeActiveIdx];

  // cumulative start offset of each clip in global timeline
  const clipOffsets = useMemo(() => {
    const offsets: number[] = [];
    let sum = 0;
    for (const c of project.clips) {
      offsets.push(sum);
      sum += c.trimEnd - c.trimStart;
    }
    return offsets;
  }, [project.clips]);

  // keep backward compat alias
  const clip = activeClip;

  const dims = ASPECT_DIMS[project.aspectRatio];
  const previewH = 380;
  const previewW = Math.round((previewH * dims.w) / dims.h);

  const update = useCallback(
    (patch: Partial<VideoProject>) =>
      onProjectChange({ ...project, ...patch, updatedAt: new Date() }),
    [project, onProjectChange]
  );

  const handleTrimSilence = useCallback(async () => {
    if (!clip) return;
    setTrimmingSilence(true);
    try {
      const audioCtx = new AudioContext();
      const arrayBuffer = await clip.file.arrayBuffer();
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
      const data = audioBuffer.getChannelData(0);
      const sampleRate = audioBuffer.sampleRate;
      const threshold = 0.02;
      const minSilence = 0.3; // seconds

      let firstSound = 0;
      let lastSound = audioBuffer.duration;

      // Find first non-silent sample
      for (let i = 0; i < data.length; i++) {
        if (Math.abs(data[i]) > threshold) { firstSound = i / sampleRate; break; }
      }
      // Find last non-silent sample
      for (let i = data.length - 1; i >= 0; i--) {
        if (Math.abs(data[i]) > threshold) { lastSound = i / sampleRate; break; }
      }

      const trimStart = Math.max(0, firstSound - 0.1);
      const trimEnd = Math.min(clip.duration, lastSound + 0.1);

      if (lastSound - firstSound > minSilence) {
        update({
          clips: project.clips.map((c) =>
            c.id === clip.id ? { ...c, trimStart, trimEnd } : c
          ),
        });
      }
      audioCtx.close();
    } catch {
      // silently fail — not critical
    } finally {
      setTrimmingSilence(false);
    }
  }, [clip, project.clips, update]);

  const handleTemplateApply = useCallback(
    (template: TemplateConfig) => {
      const preset = FILTER_PRESETS.find((p) => p.id === template.filterId);
      if (preset) {
        setActiveFilterId(preset.id);
        setAdjustments(preset.adjustments);
        setFilterStyle(buildFilterStyle(preset.adjustments));
      }
      setCaptionSettings(template.captionSettings);
      update({ aspectRatio: template.aspectRatio, targetPlatform: template.targetPlatform });
    },
    [update]
  );

  // Convert VideoPlayer local time → global timeline time + auto-advance clips
  const handleLocalTimeUpdate = useCallback((localTime: number) => {
    const globalTime = clipOffsets[safeActiveIdx] + (localTime - activeClip.trimStart);
    setCurrentTime(globalTime);
  }, [clipOffsets, safeActiveIdx, activeClip]);

  const handleClipEnded = useCallback(() => {
    if (safeActiveIdx < project.clips.length - 1) {
      setActiveClipIdx(safeActiveIdx + 1);
    }
  }, [safeActiveIdx, project.clips.length]);

  // Global seek: convert global time → clip index + local time
  const handleSeek = useCallback((globalTime: number) => {
    setCurrentTime(globalTime);
    let remaining = globalTime;
    for (let i = 0; i < project.clips.length; i++) {
      const clipLen = project.clips[i].trimEnd - project.clips[i].trimStart;
      if (remaining <= clipLen || i === project.clips.length - 1) {
        const localTime = project.clips[i].trimStart + Math.max(0, remaining);
        if (i === safeActiveIdx) {
          seekRef.current?.(localTime);
        } else {
          seekOnLoadRef.current = localTime;
          setActiveClipIdx(i);
        }
        break;
      }
      remaining -= clipLen;
    }
  }, [project.clips, safeActiveIdx]);

  // Add a new clip from a file
  const handleAddClipFile = useCallback(async (file: File) => {
    if (!file.type.startsWith("video/")) return;
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.src = url;
    await new Promise<void>((resolve) => { video.onloadedmetadata = () => resolve(); });
    const newClip: VideoClip = {
      id: generateId(),
      file,
      url,
      name: file.name,
      duration: video.duration,
      trimStart: 0,
      trimEnd: video.duration,
    };
    update({ clips: [...project.clips, newClip] });
  }, [project.clips, update]);

  const handleAddClip = useCallback(() => {
    addClipInputRef.current?.click();
  }, []);

  const handleOverlaysChange = useCallback(
    (overlays: TextOverlay[]) => update({ textOverlays: overlays }),
    [update]
  );

  const handleFilterChange = useCallback(
    (id: string, style: string, adj: ColorAdjustments) => {
      setActiveFilterId(id);
      setFilterStyle(style);
      setAdjustments(adj);
    },
    []
  );

  const handleAdjustmentsChange = useCallback((adj: ColorAdjustments) => {
    setAdjustments(adj);
    setFilterStyle(buildFilterStyle(adj));
    setActiveFilterId("custom");
  }, []);

  // combine preset filter style with vignette
  const computedFilter = filterStyle;

  return (
    <div className="flex h-full overflow-hidden">
      {/* ── Left sidebar ── */}
      <aside className="w-60 border-r border-[#2A2A2A] flex flex-col overflow-y-auto shrink-0">
        {/* Tab bar */}
        <div className="flex border-b border-[#2A2A2A] overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`shrink-0 px-3 py-2.5 text-xs font-medium transition-colors ${
                activeTab === tab
                  ? "text-[#A78BFA] border-b-2 border-[#7C3AED]"
                  : "text-[#6B7280] hover:text-white"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="p-3 flex flex-col gap-5 overflow-y-auto flex-1">
          {/* ── Templates tab ── */}
          {activeTab === "Templates" && (
            <TemplatesPanel onApply={handleTemplateApply} />
          )}

          {/* ── Edit tab ── */}
          {activeTab === "Edit" && (
            <>
              <div>
                <p className="text-xs font-medium text-[#6B7280] mb-2 uppercase tracking-wider">Platform</p>
                <div className="flex flex-col gap-1">
                  {PLATFORMS.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => update({ aspectRatio: p.ratio, targetPlatform: p.id })}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                        project.targetPlatform === p.id
                          ? "bg-[#7C3AED]/20 text-[#A78BFA] border border-[#7C3AED]/40"
                          : "text-[#6B7280] hover:bg-[#2A2A2A]"
                      }`}
                    >
                      <span>{p.icon}</span>
                      <span>{p.label}</span>
                      <span className="ml-auto text-xs opacity-60">{p.ratio}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Speed control */}
              <div>
                <p className="text-xs font-medium text-[#6B7280] mb-2 uppercase tracking-wider">Speed</p>
                <div className="flex gap-1 flex-wrap">
                  {[0.5, 0.75, 1, 1.25, 1.5, 2].map((s) => (
                    <button
                      key={s}
                      onClick={() => setPlaybackRate(s)}
                      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                        playbackRate === s
                          ? "bg-[#7C3AED]/20 text-[#A78BFA] border border-[#7C3AED]/40"
                          : "text-[#6B7280] border border-[#2A2A2A] hover:border-[#7C3AED]/40 hover:text-white"
                      }`}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Trim silence */}
              <div>
                <p className="text-xs font-medium text-[#6B7280] mb-2 uppercase tracking-wider">AI Tools</p>
                <button
                  onClick={handleTrimSilence}
                  disabled={trimmingSilence}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-[#6B7280] border border-[#2A2A2A] hover:border-[#7C3AED]/40 hover:text-white transition-colors disabled:opacity-40"
                >
                  {trimmingSilence ? (
                    <><span className="w-3 h-3 border-2 border-[#7C3AED] border-t-transparent rounded-full animate-spin" /> Trimming silence...</>
                  ) : (
                    <><span>✂️</span> Trim Silence</>
                  )}
                </button>
              </div>

              <div>
                <p className="text-xs font-medium text-[#6B7280] mb-2 uppercase tracking-wider">Clip Info</p>
                <div className="flex flex-col gap-1.5 text-xs text-[#6B7280] bg-[#1A1A1A] rounded-lg p-3">
                  {[
                    ["File", clip.name],
                    ["Duration", `${clip.duration.toFixed(1)}s`],
                    ["Trimmed", `${(clip.trimEnd - clip.trimStart).toFixed(1)}s`],
                    ["Format", clip.file.type.split("/")[1]?.toUpperCase() ?? "—"],
                    ["Size", `${(clip.file.size / 1024 / 1024).toFixed(1)} MB`],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between">
                      <span>{label}</span>
                      <span className="text-[#F9FAFB] truncate max-w-[100px] text-right">{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ── Transitions tab ── */}
          {activeTab === "Trans" && (
            <TransitionsPanel project={project} onProjectChange={onProjectChange} />
          )}

          {/* ── Reframe tab ── */}
          {activeTab === "Reframe" && (
            <ReframePanel
              aspectRatio={project.aspectRatio}
              targetPlatform={project.targetPlatform}
              onReframe={(ratio, platform) => update({ aspectRatio: ratio, targetPlatform: platform })}
            />
          )}

          {/* ── Filters tab ── */}
          {activeTab === "Filters" && (
            <FiltersPanel
              activeFilterId={activeFilterId}
              adjustments={adjustments}
              activeTransitionId={activeTransitionId}
              videoSrc={clip.url}
              onFilterChange={handleFilterChange}
              onAdjustmentsChange={handleAdjustmentsChange}
              onTransitionChange={setActiveTransitionId}
            />
          )}

          {/* ── Captions tab ── */}
          {activeTab === "Captions" && (
            <CaptionsPanel
              captions={project.captions}
              settings={captionSettings}
              videoFile={clip.file}
              onCaptionsChange={(captions) => update({ captions })}
              onSettingsChange={setCaptionSettings}
            />
          )}

          {/* ── Text tab ── */}
          {activeTab === "Text" && (
            <TextOverlayPanel
              overlays={project.textOverlays}
              selectedId={selectedOverlayId}
              currentTime={currentTime}
              clipDuration={clip.trimEnd - clip.trimStart}
              onOverlaysChange={handleOverlaysChange}
              onSelect={setSelectedOverlayId}
            />
          )}

          {/* ── Stickers tab ── */}
          {activeTab === "Stickers" && (
            <StickerPanel
              overlays={project.textOverlays}
              currentTime={currentTime}
              clipDuration={clip.trimEnd - clip.trimStart}
              onOverlaysChange={handleOverlaysChange}
              onSelect={setSelectedOverlayId}
            />
          )}

          {/* ── Music tab ── */}
          {activeTab === "Music" && (
            <MusicPanel
              music={project.music}
              onMusicChange={(m) => update({ music: m })}
            />
          )}

          {/* ── Voice tab ── */}
          {activeTab === "Voice" && (
            <VoiceEffectsPanel project={project} onProjectChange={onProjectChange} />
          )}

          {/* ── Background tab ── */}
          {activeTab === "BG" && (
            <BackgroundPanel
              videoSrc={clip.url}
              currentTime={currentTime}
              onBackgroundChange={(config, frame) => {
                setBgConfig(config);
                setBgMaskedFrame(frame);
              }}
            />
          )}

          {/* ── AI tab ── */}
          {activeTab === "AI" && (
            <AITabPanel
              project={project}
              onProjectChange={onProjectChange}
            />
          )}
        </div>
      </aside>

      {/* ── Main area ── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Video preview */}
        <div className="flex-1 flex items-center justify-center bg-[#0F0F0F] p-4 overflow-hidden">
          <div className="flex flex-col items-center gap-3">
            <div
              className="relative bg-black rounded-xl overflow-hidden"
              style={{ width: previewW, height: previewH }}
            >
              {/* Background replacement layer */}
              {bgConfig && bgMaskedFrame && (() => {
                const bgStyle: React.CSSProperties =
                  bgConfig.type === "gradient"
                    ? { background: `linear-gradient(135deg, ${bgConfig.gradientFrom}, ${bgConfig.gradientTo})` }
                    : bgConfig.type === "color"
                    ? { background: bgConfig.color }
                    : bgConfig.type === "transparent"
                    ? { backgroundImage: "linear-gradient(45deg,#333 25%,transparent 25%),linear-gradient(-45deg,#333 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#333 75%),linear-gradient(-45deg,transparent 75%,#333 75%)", backgroundSize: "16px 16px" }
                    : {};
                return (
                  <div className="absolute inset-0 z-0">
                    {/* BG colour/gradient */}
                    <div className="absolute inset-0" style={bgStyle} />
                    {/* Masked subject on top */}
                    <img
                      src={bgMaskedFrame}
                      alt=""
                      className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                    />
                  </div>
                );
              })()}

              {/* Vignette overlay */}
              {adjustments.vignette > 0 && (
                <div
                  className="absolute inset-0 z-10 rounded-xl pointer-events-none"
                  style={{
                    background: `radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,${adjustments.vignette * 0.85}) 100%)`,
                  }}
                />
              )}
              <VideoPlayer
                key={activeClip.id}
                src={activeClip.url}
                filterStyle={computedFilter}
                aspectClass="w-full h-full"
                trimStart={activeClip.trimStart}
                trimEnd={activeClip.trimEnd}
                onTimeUpdate={handleLocalTimeUpdate}
                onClipEnded={handleClipEnded}
                seekRef={seekRef}
                seekOnLoadRef={seekOnLoadRef}
                playbackRate={playbackRate}
              />
              <OverlayCanvas
                overlays={project.textOverlays}
                currentTime={currentTime}
                containerWidth={previewW}
                containerHeight={previewH}
                onOverlaysChange={handleOverlaysChange}
                selectedId={selectedOverlayId}
                onSelect={setSelectedOverlayId}
              />
              {project.captions.length > 0 && (
                <CaptionRenderer
                  captions={project.captions}
                  currentTime={currentTime}
                  settings={captionSettings}
                />
              )}
            </div>

            {/* Status badges */}
            <div className="flex items-center gap-2 flex-wrap justify-center">
              <span className="px-3 py-1 rounded-full text-xs border border-[#2A2A2A] text-[#6B7280]">
                {project.targetPlatform.charAt(0).toUpperCase() + project.targetPlatform.slice(1)} · {project.aspectRatio}
              </span>
              {activeFilterId !== "none" && (
                <span className="px-3 py-1 rounded-full text-xs border border-[#7C3AED]/40 text-[#A78BFA] bg-[#7C3AED]/10">
                  🎞 {activeFilterId === "custom" ? "Custom" : activeFilterId.charAt(0).toUpperCase() + activeFilterId.slice(1)}
                </span>
              )}
              {activeTransitionId !== "none" && (
                <span className="px-3 py-1 rounded-full text-xs border border-[#2A2A2A] text-[#6B7280]">
                  ⚡ {activeTransitionId}
                </span>
              )}
              {project.music && (
                <span className="px-3 py-1 rounded-full text-xs border border-[#EC4899]/40 text-[#F9A8D4] bg-[#EC4899]/10">
                  🎵 {project.music.name ?? "Music"}
                </span>
              )}
              {project.textOverlays.length > 0 && (
                <span className="px-3 py-1 rounded-full text-xs border border-[#2A2A2A] text-[#6B7280]">
                  {project.textOverlays.length} overlay{project.textOverlays.length > 1 ? "s" : ""}
                </span>
              )}
              {project.captions.length > 0 && (
                <span className="px-3 py-1 rounded-full text-xs border border-green-500/40 text-green-400 bg-green-500/10">
                  💬 {project.captions.length} captions
                </span>
              )}
              {bgConfig && (
                <span className="px-3 py-1 rounded-full text-xs border border-[#EC4899]/40 text-[#F9A8D4] bg-[#EC4899]/10">
                  🪄 BG removed
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Export button row */}
        <div className="flex items-center justify-end px-4 py-2 border-t border-[#2A2A2A] shrink-0">
          <button
            onClick={() => setShowExport(true)}
            className="px-5 py-2 rounded-full text-sm font-semibold klyps-gradient text-white hover:opacity-90 transition-opacity flex items-center gap-2"
          >
            ⬇️ Export
          </button>
        </div>

        {/* Timeline */}
        <div className="h-44 border-t border-[#2A2A2A] bg-[#0F0F0F] shrink-0">
          <Timeline
            clips={project.clips}
            currentTime={currentTime}
            activeClipIdx={safeActiveIdx}
            onClipsChange={(clips) => update({ clips })}
            onSeek={handleSeek}
            onAddClip={handleAddClip}
            onUndo={onUndo}
            onRedo={onRedo}
            canUndo={canUndo}
            canRedo={canRedo}
          />
          {/* Hidden input for adding clips */}
          <input
            ref={addClipInputRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleAddClipFile(file);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      {/* Export modal */}
      {showExport && (
        <ExportModal
          project={project}
          adjustments={adjustments}
          filterStyle={filterStyle}
          onClose={() => setShowExport(false)}
        />
      )}
    </div>
  );
}
