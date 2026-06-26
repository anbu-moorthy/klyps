"use client";

import { useCallback } from "react";
import { generateId } from "@/lib/utils";
import type { TextOverlay } from "@/types/editor";

interface Props {
  overlays: TextOverlay[];
  currentTime: number;
  clipDuration: number;
  onOverlaysChange: (overlays: TextOverlay[]) => void;
  onSelect: (id: string | null) => void;
}

const STICKER_GROUPS = [
  {
    label: "Reactions",
    stickers: ["🔥", "💯", "✨", "⚡", "🎯", "💥", "🚀", "👑", "💎", "🌟", "😍", "🤩"],
  },
  {
    label: "Vibes",
    stickers: ["😂", "😭", "🥹", "😤", "🥶", "🤯", "👀", "💀", "🫠", "🙏", "💪", "👏"],
  },
  {
    label: "Arrows & Shapes",
    stickers: ["⬆️", "👇", "➡️", "⬅️", "🔴", "🟢", "🟡", "🔵", "⭐", "❤️", "💜", "🖤"],
  },
  {
    label: "Text Stickers",
    stickers: ["POV", "LOL", "OMG", "NGL", "FR", "IYKYK", "NO CAP", "SLAY", "VIBE", "ICONIC", "REAL", "BASED"],
  },
];

export default function StickerPanel({
  overlays,
  currentTime,
  clipDuration,
  onOverlaysChange,
  onSelect,
}: Props) {
  const addSticker = useCallback(
    (sticker: string) => {
      const isText = sticker.length > 2 && !sticker.match(/\p{Emoji}/u);
      const overlay: TextOverlay = {
        id: generateId(),
        text: sticker,
        x: 20 + Math.random() * 50,
        y: 20 + Math.random() * 50,
        fontSize: isText ? 24 : 48,
        color: isText ? "#EC4899" : "#FFFFFF",
        fontWeight: isText ? "bold" : "normal",
        startTime: currentTime,
        endTime: Math.min(currentTime + 5, clipDuration),
      };
      onOverlaysChange([...overlays, overlay]);
      onSelect(overlay.id);
    },
    [overlays, currentTime, clipDuration, onOverlaysChange, onSelect]
  );

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs text-[#6B7280]">Tap a sticker to place it on the video at the current playhead position.</p>

      {STICKER_GROUPS.map((group) => (
        <div key={group.label}>
          <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-2">{group.label}</p>
          <div className="grid grid-cols-4 gap-1.5">
            {group.stickers.map((s) => (
              <button
                key={s}
                onClick={() => addSticker(s)}
                className="h-10 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A] hover:border-[#7C3AED]/50 hover:bg-[#7C3AED]/10 transition-all flex items-center justify-center text-xl"
                title={`Add ${s}`}
              >
                {s.length <= 2 ? (
                  <span>{s}</span>
                ) : (
                  <span className="text-[10px] font-bold text-[#EC4899]">{s}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
