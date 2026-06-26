"use client";

import { useCallback } from "react";
import { FILTER_PRESETS, TRANSITIONS, buildFilterStyle, DEFAULT_ADJUSTMENTS } from "@/lib/filters";
import type { ColorAdjustments } from "@/lib/filters";

interface Props {
  activeFilterId: string;
  adjustments: ColorAdjustments;
  activeTransitionId: string;
  videoSrc: string;
  onFilterChange: (id: string, style: string, adjustments: ColorAdjustments) => void;
  onAdjustmentsChange: (adjustments: ColorAdjustments) => void;
  onTransitionChange: (id: string) => void;
}

const SLIDERS: { key: keyof ColorAdjustments; label: string; min: number; max: number; step: number; format: (v: number) => string }[] = [
  { key: "brightness", label: "Brightness", min: 0.5, max: 1.5, step: 0.01, format: (v) => `${Math.round((v - 1) * 100) >= 0 ? "+" : ""}${Math.round((v - 1) * 100)}` },
  { key: "contrast",   label: "Contrast",   min: 0.5, max: 2.0, step: 0.01, format: (v) => `${Math.round((v - 1) * 100) >= 0 ? "+" : ""}${Math.round((v - 1) * 100)}` },
  { key: "saturation", label: "Saturation", min: 0,   max: 2.0, step: 0.01, format: (v) => `${Math.round((v - 1) * 100) >= 0 ? "+" : ""}${Math.round((v - 1) * 100)}` },
  { key: "warmth",     label: "Warmth",     min: -50, max: 50,  step: 1,    format: (v) => `${v >= 0 ? "+" : ""}${v}°` },
  { key: "vignette",   label: "Vignette",   min: 0,   max: 1,   step: 0.01, format: (v) => `${Math.round(v * 100)}%` },
];

export default function FiltersPanel({
  activeFilterId,
  adjustments,
  activeTransitionId,
  videoSrc,
  onFilterChange,
  onAdjustmentsChange,
  onTransitionChange,
}: Props) {
  const handleSlider = useCallback(
    (key: keyof ColorAdjustments, value: number) => {
      const next = { ...adjustments, [key]: value };
      onAdjustmentsChange(next);
    },
    [adjustments, onAdjustmentsChange]
  );

  const resetAdjustments = useCallback(() => {
    onAdjustmentsChange(DEFAULT_ADJUSTMENTS);
  }, [onAdjustmentsChange]);

  const isModified = JSON.stringify(adjustments) !== JSON.stringify(DEFAULT_ADJUSTMENTS);

  return (
    <div className="flex flex-col gap-5">
      {/* Filter presets grid */}
      <div>
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-2">Filters</p>
        <div className="grid grid-cols-3 gap-1.5">
          {FILTER_PRESETS.map((preset) => (
            <button
              key={preset.id}
              onClick={() => onFilterChange(preset.id, preset.style, preset.adjustments)}
              className={`flex flex-col items-center gap-1 p-2 rounded-xl border transition-all ${
                activeFilterId === preset.id
                  ? "border-[#7C3AED] bg-[#7C3AED]/20"
                  : "border-[#2A2A2A] bg-[#1A1A1A] hover:border-[#6B7280]"
              }`}
            >
              {/* Mini video thumbnail with filter applied */}
              <div
                className="w-full h-9 rounded-lg bg-[#0F0F0F] overflow-hidden relative"
                style={{ filter: preset.style }}
              >
                {videoSrc ? (
                  <video
                    src={videoSrc}
                    className="w-full h-full object-cover"
                    muted
                    playsInline
                    preload="metadata"
                    onLoadedMetadata={(e) => {
                      (e.target as HTMLVideoElement).currentTime = 0.5;
                    }}
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#7C3AED]/30 to-[#EC4899]/30" />
                )}
                {/* Vignette overlay */}
                {preset.adjustments.vignette > 0 && (
                  <div
                    className="absolute inset-0 rounded-lg pointer-events-none"
                    style={{
                      background: `radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,${preset.adjustments.vignette * 0.8}) 100%)`,
                    }}
                  />
                )}
              </div>
              <span
                className={`text-[10px] font-medium ${
                  activeFilterId === preset.id ? "text-[#A78BFA]" : "text-[#6B7280]"
                }`}
              >
                {preset.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Manual adjustments */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">Adjustments</p>
          {isModified && (
            <button
              onClick={resetAdjustments}
              className="text-xs text-[#6B7280] hover:text-[#A78BFA] transition-colors"
            >
              Reset
            </button>
          )}
        </div>

        <div className="flex flex-col gap-3">
          {SLIDERS.map(({ key, label, min, max, step, format }) => (
            <div key={key} className="flex flex-col gap-1">
              <div className="flex justify-between items-center">
                <span className="text-xs text-[#6B7280]">{label}</span>
                <span className="text-xs text-[#F9FAFB] tabular-nums w-10 text-right">
                  {format(adjustments[key] as number)}
                </span>
              </div>
              <div className="relative">
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={adjustments[key] as number}
                  onChange={(e) => handleSlider(key, parseFloat(e.target.value))}
                  className="w-full h-1.5 rounded-full appearance-none accent-[#7C3AED] bg-[#2A2A2A] cursor-pointer"
                />
                {/* Center tick mark */}
                <div
                  className="absolute top-1/2 -translate-y-1/2 w-px h-3 bg-[#3A3A3A] pointer-events-none"
                  style={{ left: `${((( (key === "warmth" ? 0 : 1) - min) / (max - min)) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Transitions */}
      <div>
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-2">Transitions</p>
        <div className="grid grid-cols-3 gap-1.5">
          {TRANSITIONS.map((t) => (
            <button
              key={t.id}
              onClick={() => onTransitionChange(t.id)}
              className={`flex flex-col items-center gap-1 p-2 rounded-xl border text-xs transition-all ${
                activeTransitionId === t.id
                  ? "border-[#7C3AED] bg-[#7C3AED]/20 text-[#A78BFA]"
                  : "border-[#2A2A2A] bg-[#1A1A1A] text-[#6B7280] hover:border-[#6B7280]"
              }`}
            >
              <span className="text-lg">{t.emoji}</span>
              <span className="text-[10px]">{t.label}</span>
            </button>
          ))}
        </div>
        <p className="text-xs text-[#3A3A3A] mt-2">Applied between clips during export.</p>
      </div>
    </div>
  );
}
