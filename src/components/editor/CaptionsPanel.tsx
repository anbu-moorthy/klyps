"use client";

import { useState, useCallback, useRef } from "react";
import type { Caption, CaptionSettings, CaptionStyle, CaptionPosition } from "@/types/editor";
import { formatDuration } from "@/lib/utils";

interface Props {
  captions: Caption[];
  settings: CaptionSettings;
  videoFile: File;
  onCaptionsChange: (captions: Caption[]) => void;
  onSettingsChange: (settings: CaptionSettings) => void;
}

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "pt", label: "Portuguese" },
  { code: "hi", label: "Hindi" },
  { code: "zh", label: "Chinese" },
  { code: "ja", label: "Japanese" },
  { code: "ko", label: "Korean" },
  { code: "ar", label: "Arabic" },
  { code: "auto", label: "Auto-detect" },
];

const STYLES: { id: CaptionStyle; label: string; preview: string }[] = [
  { id: "default",   label: "Default",   preview: "shadow" },
  { id: "boxed",     label: "Boxed",     preview: "bg" },
  { id: "outline",   label: "Outline",   preview: "stroke" },
  { id: "neon",      label: "Neon",      preview: "glow" },
  { id: "highlight", label: "Gradient",  preview: "grad" },
];

const POSITIONS: { id: CaptionPosition; label: string; icon: string }[] = [
  { id: "top",    label: "Top",    icon: "⬆️" },
  { id: "middle", label: "Middle", icon: "↔️" },
  { id: "bottom", label: "Bottom", icon: "⬇️" },
];

const COLORS = ["#FFFFFF", "#F9FAFB", "#FCD34D", "#F87171", "#34D399", "#60A5FA", "#A78BFA", "#EC4899"];
const FONT_SIZES = [16, 20, 24, 28, 32, 40];

export default function CaptionsPanel({
  captions,
  settings,
  videoFile,
  onCaptionsChange,
  onSettingsChange,
}: Props) {
  const [language, setLanguage] = useState("en");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"generate" | "style" | "edit">("generate");

  const generateCaptions = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", videoFile, videoFile.name);
      formData.append("language", language);

      const res = await fetch("/api/captions", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error ?? "Failed to generate captions");
      onCaptionsChange(data.captions);
      setActiveTab("style");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [videoFile, language, onCaptionsChange]);

  const updateCaption = useCallback(
    (id: string, text: string) => {
      onCaptionsChange(captions.map((c) => (c.id === id ? { ...c, text } : c)));
    },
    [captions, onCaptionsChange]
  );

  const deleteCaption = useCallback(
    (id: string) => {
      onCaptionsChange(captions.filter((c) => c.id !== id));
    },
    [captions, onCaptionsChange]
  );

  const updateSetting = <K extends keyof CaptionSettings>(key: K, value: CaptionSettings[K]) => {
    onSettingsChange({ ...settings, [key]: value });
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Sub-tabs */}
      <div className="flex border-b border-[#2A2A2A]">
        {(["generate", "style", "edit"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            className={`flex-1 py-2 text-xs font-medium capitalize transition-colors ${
              activeTab === t
                ? "text-[#A78BFA] border-b-2 border-[#7C3AED]"
                : "text-[#6B7280] hover:text-white"
            }`}
          >
            {t}
            {t === "edit" && captions.length > 0 && (
              <span className="ml-1 text-[10px] bg-[#7C3AED]/30 text-[#A78BFA] px-1 rounded-full">
                {captions.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Generate tab ── */}
      {activeTab === "generate" && (
        <div className="flex flex-col gap-3">
          <p className="text-xs text-[#6B7280]">
            AI transcribes your video audio and generates synced captions automatically.
          </p>

          <div>
            <p className="text-xs font-medium text-[#6B7280] mb-1.5 uppercase tracking-wider">Language</p>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#7C3AED]"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
          </div>

          <button
            onClick={generateCaptions}
            disabled={loading}
            className="px-4 py-2.5 rounded-lg text-sm font-medium klyps-gradient text-white hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Transcribing...
              </>
            ) : (
              "💬 Generate Captions"
            )}
          </button>

          {error && (
            <div className="text-xs text-red-400 bg-red-400/10 px-3 py-2 rounded-lg">
              {error}
              {error.includes("OPENAI_API_KEY") && (
                <p className="mt-1 text-[#6B7280]">
                  Add <code className="text-[#A78BFA]">OPENAI_API_KEY</code> to your <code>.env.local</code> file.
                </p>
              )}
            </div>
          )}

          {captions.length > 0 && (
            <p className="text-xs text-green-400">
              ✅ {captions.length} caption{captions.length > 1 ? "s" : ""} generated. Switch to Style or Edit tab.
            </p>
          )}

          <div className="p-3 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A]">
            <p className="text-xs text-[#6B7280] font-medium mb-1">Powered by</p>
            <p className="text-xs text-[#F9FAFB]">OpenAI Whisper</p>
            <p className="text-xs text-[#6B7280]">94–96% accuracy · 10+ languages · word-level sync</p>
          </div>
        </div>
      )}

      {/* ── Style tab ── */}
      {activeTab === "style" && (
        <div className="flex flex-col gap-4">
          {/* Caption style */}
          <div>
            <p className="text-xs font-medium text-[#6B7280] mb-2 uppercase tracking-wider">Style</p>
            <div className="grid grid-cols-3 gap-1.5">
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => updateSetting("style", s.id)}
                  className={`py-2 px-1 rounded-lg text-xs text-center transition-colors ${
                    settings.style === s.id
                      ? "bg-[#7C3AED]/20 text-[#A78BFA] border border-[#7C3AED]/40"
                      : "bg-[#1A1A1A] text-[#6B7280] border border-[#2A2A2A] hover:border-[#6B7280]"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Position */}
          <div>
            <p className="text-xs font-medium text-[#6B7280] mb-2 uppercase tracking-wider">Position</p>
            <div className="grid grid-cols-3 gap-1.5">
              {POSITIONS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => updateSetting("position", p.id)}
                  className={`flex flex-col items-center gap-1 py-2 rounded-lg text-xs transition-colors ${
                    settings.position === p.id
                      ? "bg-[#7C3AED]/20 text-[#A78BFA] border border-[#7C3AED]/40"
                      : "bg-[#1A1A1A] text-[#6B7280] border border-[#2A2A2A] hover:border-[#6B7280]"
                  }`}
                >
                  <span>{p.icon}</span>
                  <span>{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Font size */}
          <div>
            <p className="text-xs font-medium text-[#6B7280] mb-2 uppercase tracking-wider">Font Size</p>
            <div className="flex flex-wrap gap-1">
              {FONT_SIZES.map((s) => (
                <button
                  key={s}
                  onClick={() => updateSetting("fontSize", s)}
                  className={`px-2.5 py-1 rounded text-xs transition-colors ${
                    settings.fontSize === s
                      ? "bg-[#7C3AED]/30 text-[#A78BFA] border border-[#7C3AED]/50"
                      : "bg-[#1A1A1A] text-[#6B7280] border border-[#2A2A2A] hover:border-[#6B7280]"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Color */}
          <div>
            <p className="text-xs font-medium text-[#6B7280] mb-2 uppercase tracking-wider">Color</p>
            <div className="flex flex-wrap gap-1.5">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => updateSetting("color", c)}
                  className={`w-6 h-6 rounded-full border-2 transition-all ${
                    settings.color === c ? "border-[#7C3AED] scale-110" : "border-transparent hover:border-[#6B7280]"
                  }`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>

          {/* Animation */}
          <div>
            <p className="text-xs font-medium text-[#6B7280] mb-2 uppercase tracking-wider">Animation</p>
            <div className="flex flex-col gap-1">
              {(["none", "word-pop", "karaoke"] as const).map((a) => (
                <button
                  key={a}
                  onClick={() => updateSetting("animation", a)}
                  className={`px-3 py-2 rounded-lg text-xs text-left transition-colors ${
                    settings.animation === a
                      ? "bg-[#7C3AED]/20 text-[#A78BFA] border border-[#7C3AED]/40"
                      : "text-[#6B7280] hover:bg-[#2A2A2A]"
                  }`}
                >
                  {a === "none" && "Static"}
                  {a === "word-pop" && "✨ Word Pop — each word scales up"}
                  {a === "karaoke" && "🎤 Karaoke — words highlight as spoken"}
                </button>
              ))}
            </div>
          </div>

          {/* Bold */}
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#6B7280]">Bold text</span>
            <button
              onClick={() => updateSetting("bold", !settings.bold)}
              className={`w-10 h-5 rounded-full transition-colors relative ${settings.bold ? "bg-[#7C3AED]" : "bg-[#2A2A2A]"}`}
            >
              <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${settings.bold ? "left-5" : "left-0.5"}`} />
            </button>
          </div>
        </div>
      )}

      {/* ── Edit tab ── */}
      {activeTab === "edit" && (
        <div className="flex flex-col gap-2">
          {captions.length === 0 ? (
            <p className="text-xs text-[#6B7280] text-center py-4">
              No captions yet. Generate them in the Generate tab.
            </p>
          ) : (
            <>
              <p className="text-xs text-[#6B7280]">Click any caption to edit its text.</p>
              <div className="flex flex-col gap-1 max-h-64 overflow-y-auto">
                {captions.map((c) => (
                  <div
                    key={c.id}
                    className={`p-2 rounded-lg border transition-colors ${
                      editingId === c.id
                        ? "border-[#7C3AED]/60 bg-[#7C3AED]/10"
                        : "border-[#2A2A2A] bg-[#1A1A1A] hover:border-[#3A3A3A]"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] text-[#6B7280] tabular-nums shrink-0">
                        {formatDuration(c.startTime)} → {formatDuration(c.endTime)}
                      </span>
                      <button
                        onClick={() => deleteCaption(c.id)}
                        className="ml-auto text-[10px] text-[#3A3A3A] hover:text-red-400 transition-colors"
                      >
                        ✕
                      </button>
                    </div>
                    {editingId === c.id ? (
                      <textarea
                        value={c.text}
                        onChange={(e) => updateCaption(c.id, e.target.value)}
                        onBlur={() => setEditingId(null)}
                        autoFocus
                        rows={2}
                        className="w-full bg-transparent text-xs text-white resize-none focus:outline-none"
                      />
                    ) : (
                      <p
                        className="text-xs text-[#F9FAFB] cursor-pointer leading-relaxed"
                        onClick={() => setEditingId(c.id)}
                      >
                        {c.text}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              <button
                onClick={() => onCaptionsChange([])}
                className="text-xs text-red-400 hover:text-red-300 transition-colors text-left"
              >
                🗑 Clear all captions
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
