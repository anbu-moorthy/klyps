"use client";

import { useState } from "react";
import { TEMPLATES, TEMPLATE_CATEGORIES } from "@/lib/templates";
import type { TemplateConfig } from "@/types/editor";

interface Props {
  onApply: (template: TemplateConfig) => void;
}

export default function TemplatesPanel({ onApply }: Props) {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [applied, setApplied] = useState<string | null>(null);

  const filtered =
    activeCategory === "all"
      ? TEMPLATES
      : TEMPLATES.filter((t) => t.category === activeCategory);

  function handleApply(template: TemplateConfig) {
    onApply(template);
    setApplied(template.id);
    setTimeout(() => setApplied(null), 2000);
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-2">Templates</p>
        <p className="text-xs text-[#6B7280] leading-relaxed">
          Apply a style preset — aspect ratio, filter &amp; captions in one click.
        </p>
      </div>

      {/* Category filter */}
      <div className="flex flex-wrap gap-1.5">
        {TEMPLATE_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
              activeCategory === cat.id
                ? "bg-[#7C3AED]/20 text-[#A78BFA] border border-[#7C3AED]/40"
                : "text-[#6B7280] border border-[#2A2A2A] hover:border-[#7C3AED]/40 hover:text-white"
            }`}
          >
            {cat.emoji} {cat.label}
          </button>
        ))}
      </div>

      {/* Template cards */}
      <div className="flex flex-col gap-2">
        {filtered.map((template) => (
          <div
            key={template.id}
            className="rounded-xl bg-[#1A1A1A] border border-[#2A2A2A] hover:border-[#7C3AED]/40 transition-colors overflow-hidden"
          >
            {/* Card header */}
            <div className="flex items-center gap-2 px-3 py-2.5 border-b border-[#2A2A2A]">
              <span className="text-lg">{template.emoji}</span>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-[#F9FAFB] truncate">{template.name}</p>
                <p className="text-[10px] text-[#6B7280]">{template.aspectRatio} · {template.targetPlatform}</p>
              </div>
              <FilterDot filterId={template.filterId} />
            </div>

            {/* Description + tags */}
            <div className="px-3 py-2">
              <p className="text-[10px] text-[#6B7280] leading-relaxed mb-2">{template.description}</p>
              <div className="flex flex-wrap gap-1 mb-2.5">
                {template.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-1.5 py-0.5 rounded text-[9px] bg-[#2A2A2A] text-[#6B7280]"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              {/* Caption style preview */}
              <div className="flex items-center gap-2 mb-2.5">
                <span className="text-[9px] text-[#6B7280] uppercase tracking-wider">Captions:</span>
                <CaptionStylePill
                  style={template.captionSettings.style}
                  color={template.captionSettings.color}
                  bgColor={template.captionSettings.bgColor}
                />
                <span className="text-[9px] text-[#6B7280]">{template.captionSettings.animation}</span>
              </div>

              <button
                onClick={() => handleApply(template)}
                className={`w-full py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  applied === template.id
                    ? "bg-green-500/20 text-green-400 border border-green-500/40"
                    : "klyps-gradient text-white hover:opacity-90"
                }`}
              >
                {applied === template.id ? "✓ Applied!" : "Use Template"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FilterDot({ filterId }: { filterId: string }) {
  const colors: Record<string, string> = {
    none: "#6B7280",
    cinematic: "#1E3A5F",
    vibrant: "#EC4899",
    vintage: "#92400E",
    cool: "#1D4ED8",
    warm: "#B45309",
    bw: "#374151",
    dramatic: "#1F2937",
    golden: "#D97706",
    fade: "#9CA3AF",
    neon: "#7C3AED",
    matte: "#4B5563",
  };
  return (
    <div
      className="w-4 h-4 rounded-full border border-[#2A2A2A] shrink-0"
      style={{ background: colors[filterId] ?? "#6B7280" }}
      title={`Filter: ${filterId}`}
    />
  );
}

function CaptionStylePill({
  style,
  color,
  bgColor,
}: {
  style: string;
  color: string;
  bgColor: string;
}) {
  return (
    <span
      className="px-1.5 py-0.5 rounded text-[9px] font-bold"
      style={{
        color,
        background: bgColor === "transparent" ? "rgba(255,255,255,0.05)" : bgColor,
        border: "1px solid rgba(255,255,255,0.1)",
      }}
    >
      {style}
    </span>
  );
}
