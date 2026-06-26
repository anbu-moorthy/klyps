"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { formatDuration } from "@/lib/utils";

interface Props {
  src: string;
  filterStyle?: string;
  aspectClass?: string;
  onTimeUpdate?: (time: number) => void;
  onDurationReady?: (duration: number) => void;
  onClipEnded?: () => void;
  trimStart?: number;
  trimEnd?: number;
  seekRef?: React.MutableRefObject<((t: number) => void) | null>;
  seekOnLoadRef?: React.MutableRefObject<number | null>;
  playbackRate?: number;
}

export default function VideoPlayer({
  src,
  filterStyle = "",
  aspectClass = "aspect-video",
  onTimeUpdate,
  onDurationReady,
  trimStart = 0,
  trimEnd,
  seekRef,
  seekOnLoadRef,
  onClipEnded,
  playbackRate = 1,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [showVolume, setShowVolume] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // expose seek function to parent via ref
  useEffect(() => {
    if (seekRef) {
      seekRef.current = (t: number) => {
        if (videoRef.current) videoRef.current.currentTime = t;
        setCurrentTime(t);
      };
    }
  }, [seekRef]);

  // sync playback rate
  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = playbackRate;
  }, [playbackRate]);

  const effectiveDuration = trimEnd ?? duration;

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  }, []);

  const handleTimeUpdate = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    const t = v.currentTime;
    setCurrentTime(t);
    onTimeUpdate?.(t);
    // stop at trim end or advance to next clip
    if (trimEnd && t >= trimEnd) {
      if (onClipEnded) {
        onClipEnded();
      } else {
        v.pause();
        setPlaying(false);
      }
    }
  }, [onTimeUpdate, trimEnd, onClipEnded]);

  const handleLoadedMetadata = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    setDuration(v.duration);
    onDurationReady?.(v.duration);
    // use pending cross-clip seek if set, otherwise go to trimStart
    if (seekOnLoadRef && seekOnLoadRef.current !== null) {
      v.currentTime = seekOnLoadRef.current;
      seekOnLoadRef.current = null;
    } else if (trimStart > 0) {
      v.currentTime = trimStart;
    }
  }, [onDurationReady, trimStart, seekOnLoadRef]);

  const seek = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const bar = progressRef.current;
    const v = videoRef.current;
    if (!bar || !v) return;
    const rect = bar.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const range = effectiveDuration - trimStart;
    v.currentTime = trimStart + pct * range;
  }, [trimStart, effectiveDuration]);

  const handleVolumeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (videoRef.current) videoRef.current.volume = val;
    setMuted(val === 0);
  }, []);

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    const next = !muted;
    setMuted(next);
    v.muted = next;
  }, [muted]);

  const skip = useCallback((secs: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(trimStart, Math.min(effectiveDuration, v.currentTime + secs));
  }, [trimStart, effectiveDuration]);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen();
      setFullscreen(true);
    } else {
      document.exitFullscreen();
      setFullscreen(false);
    }
  }, []);

  // keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      if (e.code === "Space") { e.preventDefault(); togglePlay(); }
      if (e.code === "ArrowLeft") skip(-5);
      if (e.code === "ArrowRight") skip(5);
      if (e.code === "KeyM") toggleMute();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [togglePlay, skip, toggleMute]);

  const progressPct = duration > 0
    ? ((currentTime - trimStart) / (effectiveDuration - trimStart)) * 100
    : 0;

  const volumeIcon = muted || volume === 0 ? "🔇" : volume < 0.5 ? "🔉" : "🔊";

  return (
    <div
      ref={containerRef}
      className="flex flex-col gap-2 w-full"
    >
      {/* Video */}
      <div
        className={`relative bg-black overflow-hidden cursor-pointer group ${aspectClass}`}
        onClick={togglePlay}
      >
        <video
          ref={videoRef}
          src={src}
          className="w-full h-full object-contain"
          style={{ filter: filterStyle }}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={() => setPlaying(false)}
          playsInline
        />

        {/* Play overlay */}
        {!playing && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-16 h-16 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <span className="text-2xl ml-1">▶</span>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-2 px-1">
        {/* Progress bar */}
        <div
          ref={progressRef}
          className="h-1.5 bg-[#2A2A2A] rounded-full cursor-pointer group/bar relative"
          onClick={seek}
        >
          <div
            className="h-full klyps-gradient rounded-full transition-all pointer-events-none"
            style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
          />
          {/* Scrub handle */}
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white shadow opacity-0 group-hover/bar:opacity-100 transition-opacity pointer-events-none"
            style={{ left: `calc(${Math.min(100, Math.max(0, progressPct))}% - 6px)` }}
          />
        </div>

        {/* Buttons row */}
        <div className="flex items-center gap-2">
          {/* Skip back */}
          <button
            onClick={() => skip(-5)}
            className="text-[#6B7280] hover:text-white transition-colors text-sm px-1"
            title="Back 5s"
          >
            ⏪
          </button>

          {/* Play/Pause */}
          <button
            onClick={togglePlay}
            className="w-8 h-8 rounded-full klyps-gradient flex items-center justify-center text-white text-sm hover:opacity-90 transition-opacity"
          >
            {playing ? "⏸" : "▶"}
          </button>

          {/* Skip forward */}
          <button
            onClick={() => skip(5)}
            className="text-[#6B7280] hover:text-white transition-colors text-sm px-1"
            title="Forward 5s"
          >
            ⏩
          </button>

          {/* Time */}
          <span className="text-xs text-[#6B7280] tabular-nums ml-1">
            {formatDuration(currentTime)} / {formatDuration(effectiveDuration)}
          </span>

          <div className="ml-auto flex items-center gap-2 relative">
            {/* Volume */}
            <div className="relative flex items-center gap-1">
              <button
                onClick={toggleMute}
                onMouseEnter={() => setShowVolume(true)}
                className="text-[#6B7280] hover:text-white transition-colors text-sm"
              >
                {volumeIcon}
              </button>
              {showVolume && (
                <div
                  className="flex items-center gap-1"
                  onMouseLeave={() => setShowVolume(false)}
                >
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={muted ? 0 : volume}
                    onChange={handleVolumeChange}
                    className="w-16 h-1 accent-[#7C3AED]"
                  />
                </div>
              )}
            </div>

            {/* Fullscreen */}
            <button
              onClick={toggleFullscreen}
              className="text-[#6B7280] hover:text-white transition-colors text-sm"
              title="Fullscreen"
            >
              {fullscreen ? "⛶" : "⛶"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
