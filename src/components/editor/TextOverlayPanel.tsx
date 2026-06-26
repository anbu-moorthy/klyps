"use client";

import { useState, useCallback } from "react";
import { generateId } from "@/lib/utils";
import type { TextOverlay } from "@/types/editor";

interface Props {
  overlays: TextOverlay[];
  selectedId: string | null;
  currentTime: number;
  clipDuration: number;
  onOverlaysChange: (overlays: TextOverlay[]) => void;
  onSelect: (id: string | null) => void;
}

const FONT_SIZES = [16, 20, 24, 32, 40, 56, 72];
const COLORS = [
  "#FFFFFF", "#F9FAFB", "#FCD34D", "#F87171",
  "#34D399", "#60A5FA", "#A78BFA", "#EC4899",
  "#000000", "#1F2937",
];
const ANIMATION_PRESETS: { id: TextOverlay["animation"]; label: string; emoji: string }[] = [
  { id: "none",      label: "None",      emoji: "—"  },
  { id: "fade-in",   label: "Fade In",   emoji: "🌅" },
  { id: "pop",       label: "Pop",       emoji: "💥" },
  { id: "slide-up",  label: "Slide Up",  emoji: "⬆️" },
  { id: "bounce",    label: "Bounce",    emoji: "🏀" },
  { id: "glow",      label: "Glow",      emoji: "✨" },
];

export default function TextOverlayPanel({
  overlays,
  selectedId,
  currentTime,
  clipDuration,
  onOverlaysChange,
  onSelect,
}: Props) {
  const [text, setText] = useState("Your text here");
  const [fontSize, setFontSize] = useState(32);
  const [color, setColor] = useState("#FFFFFF");
  const [fontWeight, setFontWeight] = useState<"normal" | "bold">("bold");
  const [animation, setAnimation] = useState<TextOverlay["animation"]>("none");

  const selected = overlays.find((o) => o.id === selectedId);

  const addOverlay = useCallback(() => {
    const overlay: TextOverlay = {
      id: generateId(),
      text,
      x: 10,
      y: 40,
      fontSize,
      color,
      fontWeight,
      animation,
      startTime: currentTime,
      endTime: Math.min(currentTime + 3, clipDuration),
    };
    onOverlaysChange([...overlays, overlay]);
    onSelect(overlay.id);
  }, [text, fontSize, color, fontWeight, currentTime, clipDuration, overlays, onOverlaysChange, onSelect]);

  const updateSelected = useCallback(
    (patch: Partial<TextOverlay>) => {
      if (!selectedId) return;
      onOverlaysChange(overlays.map((o) => (o.id === selectedId ? { ...o, ...patch } : o)));
    },
    [selectedId, overlays, onOverlaysChange]
  );

  const deleteSelected = useCallback(() => {
    onOverlaysChange(overlays.filter((o) => o.id !== selectedId));
    onSelect(null);
  }, [selectedId, overlays, onOverlaysChange, onSelect]);

  return (
    <div className="flex flex-col gap-4">
      {/* Add new text */}
      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">Add Text</p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={2}
          className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-3 py-2 text-sm text-white resize-none focus:outline-none focus:border-[#7C3AED]"
          placeholder="Type your text..."
        />

        {/* Font size */}
        <div className="flex flex-wrap gap-1">
          {FONT_SIZES.map((s) => (
            <button
              key={s}
              onClick={() => setFontSize(s)}
              className={`px-2 py-1 rounded text-xs transition-colors ${
                fontSize === s
                  ? "bg-[#7C3AED]/30 text-[#A78BFA] border border-[#7C3AED]/50"
                  : "bg-[#1A1A1A] text-[#6B7280] border border-[#2A2A2A] hover:border-[#6B7280]"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Color picker */}
        <div className="flex flex-wrap gap-1">
          {COLORS.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={`w-6 h-6 rounded-full border-2 transition-all ${
                color === c ? "border-[#7C3AED] scale-110" : "border-transparent hover:border-[#6B7280]"
              }`}
              style={{ background: c }}
            />
          ))}
        </div>

        {/* Bold toggle */}
        <div className="flex gap-2">
          <button
            onClick={() => setFontWeight(fontWeight === "bold" ? "normal" : "bold")}
            className={`px-3 py-1 rounded text-xs font-bold transition-colors ${
              fontWeight === "bold"
                ? "bg-[#7C3AED]/30 text-[#A78BFA] border border-[#7C3AED]/50"
                : "bg-[#1A1A1A] text-[#6B7280] border border-[#2A2A2A]"
            }`}
          >
            B
          </button>
        </div>

        {/* Animation presets */}
        <div>
          <p className="text-[10px] text-[#6B7280] uppercase tracking-wider mb-1">Animation</p>
          <div className="flex flex-wrap gap-1">
            {ANIMATION_PRESETS.map((a) => (
              <button
                key={a.id}
                onClick={() => setAnimation(a.id)}
                className={`px-2 py-1 rounded text-[10px] transition-colors flex items-center gap-1 ${
                  animation === a.id
                    ? "bg-[#7C3AED]/30 text-[#A78BFA] border border-[#7C3AED]/50"
                    : "bg-[#1A1A1A] text-[#6B7280] border border-[#2A2A2A] hover:border-[#6B7280]"
                }`}
              >
                {a.emoji} {a.label}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={addOverlay}
          className="px-4 py-2 rounded-lg text-sm font-medium klyps-gradient text-white hover:opacity-90 transition-opacity"
        >
          + Add Text
        </button>
      </div>

      {/* Edit selected overlay */}
      {selected && (
        <div className="flex flex-col gap-2 border-t border-[#2A2A2A] pt-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#A78BFA] uppercase tracking-wider">Edit Selected</p>
            <button
              onClick={deleteSelected}
              className="text-xs text-red-400 hover:text-red-300 transition-colors"
            >
              🗑 Delete
            </button>
          </div>

          <textarea
            value={selected.text}
            onChange={(e) => updateSelected({ text: e.target.value })}
            rows={2}
            className="w-full bg-[#1A1A1A] border border-[#7C3AED]/40 rounded-lg px-3 py-2 text-sm text-white resize-none focus:outline-none focus:border-[#7C3AED]"
          />

          <div className="flex flex-wrap gap-1">
            {FONT_SIZES.map((s) => (
              <button
                key={s}
                onClick={() => updateSelected({ fontSize: s })}
                className={`px-2 py-1 rounded text-xs transition-colors ${
                  selected.fontSize === s
                    ? "bg-[#7C3AED]/30 text-[#A78BFA] border border-[#7C3AED]/50"
                    : "bg-[#1A1A1A] text-[#6B7280] border border-[#2A2A2A] hover:border-[#6B7280]"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => updateSelected({ color: c })}
                className={`w-6 h-6 rounded-full border-2 transition-all ${
                  selected.color === c ? "border-[#7C3AED] scale-110" : "border-transparent hover:border-[#6B7280]"
                }`}
                style={{ background: c }}
              />
            ))}
          </div>

          <div className="flex gap-1 text-xs text-[#6B7280]">
            <span>In: {selected.startTime.toFixed(1)}s</span>
            <span>·</span>
            <span>Out: {selected.endTime.toFixed(1)}s</span>
          </div>
        </div>
      )}

      {/* Overlays list */}
      {overlays.length > 0 && (
        <div className="flex flex-col gap-1 border-t border-[#2A2A2A] pt-3">
          <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-1">
            Text Layers ({overlays.length})
          </p>
          {overlays.map((o) => (
            <button
              key={o.id}
              onClick={() => onSelect(o.id)}
              className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-left transition-colors ${
                selectedId === o.id
                  ? "bg-[#7C3AED]/20 text-[#A78BFA] border border-[#7C3AED]/40"
                  : "text-[#6B7280] hover:bg-[#2A2A2A]"
              }`}
            >
              <span
                className="w-4 h-4 rounded-sm shrink-0 flex items-center justify-center text-[8px] font-bold"
                style={{ background: o.color, color: o.color === "#FFFFFF" || o.color === "#F9FAFB" ? "#000" : "#fff" }}
              >
                T
              </span>
              <span className="truncate">{o.text}</span>
              <span className="ml-auto shrink-0 opacity-50">{o.startTime.toFixed(1)}s</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
