"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { formatDuration, generateId } from "@/lib/utils";
import type { VideoClip } from "@/types/editor";

interface Props {
  clips: VideoClip[];
  currentTime: number;
  activeClipIdx: number;
  onClipsChange: (clips: VideoClip[]) => void;
  onSeek: (time: number) => void;
  onAddClip: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

const TIMELINE_HEIGHT = 64;
const MIN_CLIP_DURATION = 0.5;

export default function Timeline({
  clips,
  currentTime,
  activeClipIdx,
  onClipsChange,
  onSeek,
  onAddClip,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
}: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(
    clips[0]?.id ?? null
  );
  const [dragging, setDragging] = useState<{
    type: "trim-start" | "trim-end" | "playhead";
    clipId?: string;
    startX: number;
    startValue: number;
  } | null>(null);

  const totalDuration = clips.reduce(
    (sum, c) => sum + (c.trimEnd - c.trimStart),
    0
  );

  const timeToPercent = useCallback(
    (t: number) => (totalDuration > 0 ? (t / totalDuration) * 100 : 0),
    [totalDuration]
  );

  const pxToTime = useCallback(
    (px: number) => {
      const track = trackRef.current;
      if (!track || totalDuration === 0) return 0;
      return (px / track.clientWidth) * totalDuration;
    },
    [totalDuration]
  );

  /* ── Playhead click-to-seek ── */
  const handleTrackClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (dragging) return;
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const t = pxToTime(e.clientX - rect.left);
      onSeek(Math.max(0, Math.min(totalDuration, t)));
    },
    [dragging, pxToTime, onSeek, totalDuration]
  );

  /* ── Drag start ── */
  const startDrag = useCallback(
    (
      e: React.MouseEvent,
      type: "trim-start" | "trim-end" | "playhead",
      clipId?: string
    ) => {
      e.stopPropagation();
      const clip = clips.find((c) => c.id === clipId);
      const startValue =
        type === "trim-start"
          ? clip?.trimStart ?? 0
          : type === "trim-end"
          ? clip?.trimEnd ?? 0
          : currentTime;
      setDragging({ type, clipId, startX: e.clientX, startValue });
    },
    [clips, currentTime]
  );

  /* ── Drag move ── */
  useEffect(() => {
    if (!dragging) return;

    const onMove = (e: MouseEvent) => {
      const dx = e.clientX - dragging.startX;
      const dt = pxToTime(dx);

      if (dragging.type === "playhead") {
        onSeek(Math.max(0, Math.min(totalDuration, dragging.startValue + dt)));
        return;
      }

      const clip = clips.find((c) => c.id === dragging.clipId);
      if (!clip) return;
      const updated = clips.map((c) => {
        if (c.id !== dragging.clipId) return c;
        if (dragging.type === "trim-start") {
          const newStart = Math.max(
            0,
            Math.min(c.trimEnd - MIN_CLIP_DURATION, dragging.startValue + dt)
          );
          return { ...c, trimStart: newStart };
        } else {
          const newEnd = Math.min(
            c.duration,
            Math.max(c.trimStart + MIN_CLIP_DURATION, dragging.startValue + dt)
          );
          return { ...c, trimEnd: newEnd };
        }
      });
      onClipsChange(updated);
    };

    const onUp = () => setDragging(null);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dragging, clips, pxToTime, onSeek, onClipsChange, totalDuration]);

  /* ── Keyboard ── */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      if ((e.metaKey || e.ctrlKey) && e.key === "z") {
        e.preventDefault();
        e.shiftKey ? onRedo() : onUndo();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onUndo, onRedo]);

  /* ── Split at playhead ── */
  const splitAtPlayhead = useCallback(() => {
    const clip = clips.find((c) => c.id === selectedClipId);
    if (!clip) return;

    // currentTime is relative to total timeline; convert to clip-local time
    let offset = 0;
    for (const c of clips) {
      const len = c.trimEnd - c.trimStart;
      if (c.id === clip.id) break;
      offset += len;
    }
    const localTime = clip.trimStart + (currentTime - offset);

    if (
      localTime <= clip.trimStart + MIN_CLIP_DURATION ||
      localTime >= clip.trimEnd - MIN_CLIP_DURATION
    )
      return;

    const left: VideoClip = { ...clip, trimEnd: localTime };
    const right: VideoClip = {
      ...clip,
      id: generateId(),
      trimStart: localTime,
    };
    onClipsChange(clips.map((c) => (c.id === clip.id ? left : c)).concat([right].filter(() => {
      const idx = clips.findIndex(c => c.id === clip.id);
      return idx === clips.length - 1;
    })));
    // proper insertion
    const idx = clips.findIndex((c) => c.id === clip.id);
    const next = [
      ...clips.slice(0, idx),
      left,
      right,
      ...clips.slice(idx + 1),
    ];
    onClipsChange(next);
  }, [clips, selectedClipId, currentTime, onClipsChange]);

  /* ── Delete selected clip ── */
  const deleteClip = useCallback(() => {
    if (clips.length <= 1) return;
    onClipsChange(clips.filter((c) => c.id !== selectedClipId));
    setSelectedClipId(clips.find((c) => c.id !== selectedClipId)?.id ?? null);
  }, [clips, selectedClipId, onClipsChange]);

  /* ── Playhead left % across full timeline ── */
  const playheadPct = timeToPercent(currentTime);

  return (
    <div className="flex flex-col h-full select-none">
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-[#2A2A2A] shrink-0">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (⌘Z)"
          className="px-2 py-1 rounded text-xs text-[#6B7280] hover:text-white hover:bg-[#2A2A2A] disabled:opacity-30 transition-colors"
        >
          ↩ Undo
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (⌘⇧Z)"
          className="px-2 py-1 rounded text-xs text-[#6B7280] hover:text-white hover:bg-[#2A2A2A] disabled:opacity-30 transition-colors"
        >
          ↪ Redo
        </button>

        <div className="w-px h-4 bg-[#2A2A2A] mx-1" />

        <button
          onClick={splitAtPlayhead}
          disabled={!selectedClipId}
          title="Split at playhead"
          className="px-2 py-1 rounded text-xs text-[#6B7280] hover:text-white hover:bg-[#2A2A2A] disabled:opacity-30 transition-colors flex items-center gap-1"
        >
          ✂️ Split
        </button>

        <button
          onClick={deleteClip}
          disabled={clips.length <= 1 || !selectedClipId}
          title="Delete selected clip"
          className="px-2 py-1 rounded text-xs text-[#6B7280] hover:text-red-400 hover:bg-[#2A2A2A] disabled:opacity-30 transition-colors"
        >
          🗑 Delete
        </button>

        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={onAddClip}
            title="Add clip"
            className="px-2 py-1 rounded text-xs text-[#6B7280] hover:text-[#A78BFA] hover:bg-[#2A2A2A] transition-colors flex items-center gap-1"
          >
            ➕ Add Clip
          </button>
          <span className="text-xs text-[#6B7280] tabular-nums">
            {formatDuration(currentTime)} / {formatDuration(totalDuration)}
          </span>
        </div>
      </div>

      {/* Time ruler */}
      <div className="relative h-5 bg-[#0F0F0F] border-b border-[#2A2A2A] shrink-0 overflow-hidden">
        {Array.from({ length: 11 }).map((_, i) => {
          const t = (totalDuration / 10) * i;
          return (
            <div
              key={i}
              className="absolute top-0 flex flex-col items-center"
              style={{ left: `${i * 10}%` }}
            >
              <div className="w-px h-2 bg-[#3A3A3A]" />
              <span className="text-[9px] text-[#3A3A3A] mt-0.5 tabular-nums">
                {formatDuration(t)}
              </span>
            </div>
          );
        })}
      </div>

      {/* Track area */}
      <div
        ref={trackRef}
        className="relative flex-1 bg-[#0F0F0F] overflow-x-auto cursor-crosshair"
        style={{ minHeight: TIMELINE_HEIGHT }}
        onClick={handleTrackClick}
      >
        {/* Clips */}
        <div className="relative flex h-full items-center px-0">
          {clips.map((clip, clipIndex) => {
            const clipLen = clip.trimEnd - clip.trimStart;
            const widthPct = (clipLen / totalDuration) * 100;
            const isSelected = clip.id === selectedClipId;
            const isPlaying = clipIndex === activeClipIdx;

            return (
              <div
                key={clip.id}
                className="relative h-12 shrink-0 group"
                style={{ width: `${widthPct}%` }}
                onClick={(e) => { e.stopPropagation(); setSelectedClipId(clip.id); }}
              >
                {/* Clip body */}
                <div
                  className={`absolute inset-y-0 inset-x-0 rounded-lg border-2 transition-colors overflow-hidden ${
                    isPlaying
                      ? "border-[#EC4899] bg-[#EC4899]/10"
                      : isSelected
                      ? "border-[#7C3AED] bg-[#7C3AED]/20"
                      : "border-[#3A3A3A] bg-[#1A1A1A] hover:border-[#6B7280]"
                  }`}
                >
                  {/* Waveform bars (decorative) */}
                  <div className="absolute inset-0 flex items-center gap-px px-2 overflow-hidden opacity-40">
                    {Array.from({ length: 40 }).map((_, i) => (
                      <div
                        key={i}
                        className="w-0.5 rounded-full shrink-0"
                        style={{
                          height: `${20 + Math.sin(i * 0.8) * 15 + Math.random() * 10}%`,
                          background: isSelected ? "#A78BFA" : "#6B7280",
                        }}
                      />
                    ))}
                  </div>

                  {/* Clip label */}
                  <div className="absolute bottom-1 left-2 right-2 flex items-center justify-between">
                    <span className="text-[9px] text-white/60 truncate">
                      {clip.name}
                    </span>
                    <span className="text-[9px] text-white/40 tabular-nums shrink-0 ml-1">
                      {formatDuration(clipLen)}
                    </span>
                  </div>
                </div>

                {/* Trim start handle */}
                <div
                  className="absolute left-0 top-0 bottom-0 w-3 flex items-center justify-center cursor-ew-resize z-10 group/handle"
                  onMouseDown={(e) => startDrag(e, "trim-start", clip.id)}
                >
                  <div className="w-1 h-8 rounded-full bg-[#7C3AED] opacity-0 group-hover/handle:opacity-100 group-hover:opacity-60 transition-opacity" />
                </div>

                {/* Trim end handle */}
                <div
                  className="absolute right-0 top-0 bottom-0 w-3 flex items-center justify-center cursor-ew-resize z-10 group/handle"
                  onMouseDown={(e) => startDrag(e, "trim-end", clip.id)}
                >
                  <div className="w-1 h-8 rounded-full bg-[#7C3AED] opacity-0 group-hover/handle:opacity-100 group-hover:opacity-60 transition-opacity" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Playhead */}
        <div
          className="absolute top-0 bottom-0 z-20 pointer-events-none"
          style={{ left: `${playheadPct}%` }}
        >
          {/* Line */}
          <div className="absolute top-0 bottom-0 w-px bg-[#EC4899]" />
          {/* Handle */}
          <div
            className="absolute -top-0 -left-2 w-4 h-4 cursor-ew-resize pointer-events-auto"
            onMouseDown={(e) => startDrag(e, "playhead")}
          >
            <div className="w-0 h-0 border-l-[8px] border-r-[8px] border-t-[10px] border-l-transparent border-r-transparent border-t-[#EC4899]" />
          </div>
        </div>
      </div>

      {/* Trim info bar for selected clip */}
      {selectedClipId && (() => {
        const clip = clips.find((c) => c.id === selectedClipId);
        if (!clip) return null;
        return (
          <div className="flex items-center gap-3 px-3 py-1.5 border-t border-[#2A2A2A] bg-[#1A1A1A] shrink-0">
            <span className="text-xs text-[#6B7280]">Selected:</span>
            <span className="text-xs text-[#A78BFA] truncate max-w-[120px]">{clip.name}</span>
            <span className="text-xs text-[#6B7280]">
              In: <span className="text-white tabular-nums">{formatDuration(clip.trimStart)}</span>
            </span>
            <span className="text-xs text-[#6B7280]">
              Out: <span className="text-white tabular-nums">{formatDuration(clip.trimEnd)}</span>
            </span>
            <span className="text-xs text-[#6B7280]">
              Dur: <span className="text-white tabular-nums">{formatDuration(clip.trimEnd - clip.trimStart)}</span>
            </span>
          </div>
        );
      })()}
    </div>
  );
}
