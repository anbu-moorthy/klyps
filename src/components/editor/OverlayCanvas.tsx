"use client";

import { useRef, useState, useCallback } from "react";
import type { TextOverlay } from "@/types/editor";

interface Props {
  overlays: TextOverlay[];
  currentTime: number;
  containerWidth: number;
  containerHeight: number;
  onOverlaysChange: (overlays: TextOverlay[]) => void;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

export default function OverlayCanvas({
  overlays,
  currentTime,
  containerWidth,
  containerHeight,
  onOverlaysChange,
  selectedId,
  onSelect,
}: Props) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);

  const visibleOverlays = overlays.filter(
    (o) => currentTime >= o.startTime && currentTime <= o.endTime
  );

  const startDrag = useCallback(
    (e: React.MouseEvent, id: string, origX: number, origY: number) => {
      e.stopPropagation();
      onSelect(id);
      draggingRef.current = { id, startX: e.clientX, startY: e.clientY, origX, origY };

      const onMove = (ev: MouseEvent) => {
        const d = draggingRef.current;
        if (!d) return;
        const dx = ((ev.clientX - d.startX) / containerWidth) * 100;
        const dy = ((ev.clientY - d.startY) / containerHeight) * 100;
        onOverlaysChange(
          overlays.map((o) =>
            o.id === d.id
              ? { ...o, x: Math.max(0, Math.min(95, d.origX + dx)), y: Math.max(0, Math.min(95, d.origY + dy)) }
              : o
          )
        );
      };

      const onUp = () => {
        draggingRef.current = null;
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };

      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    },
    [overlays, containerWidth, containerHeight, onOverlaysChange, onSelect]
  );

  return (
    <div
      ref={canvasRef}
      className="absolute inset-0"
      onClick={() => onSelect(null)}
    >
      {visibleOverlays.map((overlay) => (
        <div
          key={overlay.id}
          className={`absolute cursor-move select-none ${
            selectedId === overlay.id
              ? "outline outline-2 outline-[#7C3AED] outline-offset-2 rounded"
              : ""
          } ${overlay.animation && overlay.animation !== "none" ? `overlay-${overlay.animation}` : ""}`}
          style={{
            left: `${overlay.x}%`,
            top: `${overlay.y}%`,
            fontSize: overlay.fontSize,
            color: overlay.color,
            fontWeight: overlay.fontWeight,
            textShadow: "0 1px 4px rgba(0,0,0,0.8)",
            maxWidth: "90%",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
          onMouseDown={(e) => startDrag(e, overlay.id, overlay.x, overlay.y)}
        >
          {overlay.text}
        </div>
      ))}
    </div>
  );
}
