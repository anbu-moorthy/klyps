"use client";

import { useState, useRef, useCallback } from "react";
import { removeBackground, BG_PRESETS } from "@/lib/backgroundRemoval";
import type { BackgroundConfig } from "@/lib/backgroundRemoval";

interface Props {
  videoSrc: string;
  currentTime: number;
  onBackgroundChange: (config: BackgroundConfig | null, maskedFrameUrl: string | null) => void;
}

export default function BackgroundPanel({ videoSrc, currentTime, onBackgroundChange }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [maskedFrame, setMaskedFrame] = useState<string | null>(null);
  const [selectedBg, setSelectedBg] = useState<string>("klyps");
  const [customColor, setCustomColor] = useState("#7C3AED");
  const [step, setStep] = useState<"capture" | "choose">("capture");

  const handleRemoveBg = useCallback(async () => {
    const v = videoRef.current;
    if (!v) return;
    setLoading(true);
    setError(null);
    try {
      const masked = await removeBackground(v, currentTime);
      setMaskedFrame(masked);
      setStep("choose");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Background removal failed");
    } finally {
      setLoading(false);
    }
  }, [currentTime]);

  const applyBackground = useCallback(() => {
    if (!maskedFrame) return;
    const preset = BG_PRESETS.find((p) => p.id === selectedBg);
    const config: BackgroundConfig = preset?.config ?? { type: "color", color: customColor };
    onBackgroundChange(config, maskedFrame);
  }, [maskedFrame, selectedBg, customColor, onBackgroundChange]);

  const reset = useCallback(() => {
    setMaskedFrame(null);
    setStep("capture");
    onBackgroundChange(null, null);
  }, [onBackgroundChange]);

  const renderPreview = (preview: string) => {
    if (preview === "checkerboard") {
      return (
        <div
          className="w-full h-full rounded"
          style={{
            backgroundImage:
              "linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)",
            backgroundSize: "8px 8px",
            backgroundPosition: "0 0, 0 4px, 4px -4px, -4px 0",
          }}
        />
      );
    }
    if (preview.startsWith("gradient:")) {
      const [, from, to] = preview.split(":");
      return (
        <div
          className="w-full h-full rounded"
          style={{ background: `linear-gradient(135deg, #${from}, #${to})` }}
        />
      );
    }
    return <div className="w-full h-full rounded" style={{ background: preview }} />;
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <span className="text-xl">🪄</span>
        <div>
          <p className="text-sm font-semibold text-[#F9FAFB]">Background Removal</p>
          <p className="text-xs text-[#6B7280]">Remove & replace — no green screen</p>
        </div>
      </div>

      {/* Hidden video for frame capture */}
      <video
        ref={videoRef}
        src={videoSrc}
        className="hidden"
        crossOrigin="anonymous"
        playsInline
        muted
      />

      {step === "capture" && (
        <div className="flex flex-col gap-3">
          <p className="text-xs text-[#6B7280]">
            AI removes the background from the current frame. Works best with clear subject-background contrast.
          </p>

          <div className="p-3 rounded-xl bg-[#1A1A1A] border border-[#2A2A2A] text-xs text-[#6B7280]">
            <p className="font-medium text-[#F9FAFB] mb-1">Current frame</p>
            <p>⏱ At {currentTime.toFixed(1)}s — pause on the frame you want to use as the base.</p>
          </div>

          <button
            onClick={handleRemoveBg}
            disabled={loading}
            className="px-4 py-2.5 rounded-lg text-sm font-semibold klyps-gradient text-white hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Removing background...
              </>
            ) : (
              "🪄 Remove Background"
            )}
          </button>

          {error && (
            <div className="text-xs text-red-400 bg-red-400/10 px-3 py-2 rounded-lg">
              {error}
              {error.includes("REPLICATE_API_TOKEN") && (
                <p className="mt-1 text-[#6B7280]">
                  Add <code className="text-[#A78BFA]">REPLICATE_API_TOKEN</code> to <code>.env.local</code>.
                </p>
              )}
            </div>
          )}

          <div className="p-3 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A]">
            <p className="text-xs text-[#6B7280] font-medium mb-1">Powered by</p>
            <p className="text-xs text-[#F9FAFB]">Replicate · remove-bg model</p>
            <p className="text-xs text-[#6B7280]">High-quality matting · handles hair & edges</p>
          </div>
        </div>
      )}

      {step === "choose" && maskedFrame && (
        <div className="flex flex-col gap-3">
          {/* Preview */}
          <div className="rounded-xl overflow-hidden border border-[#2A2A2A] relative" style={{ height: 120 }}>
            {/* Background layer */}
            {(() => {
              const preset = BG_PRESETS.find((p) => p.id === selectedBg);
              const preview = preset?.preview ?? customColor;
              return (
                <div className="absolute inset-0">
                  {renderPreview(preview)}
                </div>
              );
            })()}
            {/* Subject layer */}
            <img
              src={maskedFrame}
              alt="Subject"
              className="absolute inset-0 w-full h-full object-contain"
            />
          </div>

          {/* Background presets */}
          <div>
            <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-2">Background</p>
            <div className="grid grid-cols-4 gap-1.5">
              {BG_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => setSelectedBg(preset.id)}
                  className={`flex flex-col items-center gap-1 p-1.5 rounded-lg border transition-all ${
                    selectedBg === preset.id
                      ? "border-[#7C3AED]"
                      : "border-[#2A2A2A] hover:border-[#6B7280]"
                  }`}
                >
                  <div className="w-full h-7 rounded overflow-hidden">
                    {renderPreview(preset.preview)}
                  </div>
                  <span className={`text-[9px] ${selectedBg === preset.id ? "text-[#A78BFA]" : "text-[#6B7280]"}`}>
                    {preset.label}
                  </span>
                </button>
              ))}

              {/* Custom color */}
              <button
                onClick={() => setSelectedBg("custom")}
                className={`flex flex-col items-center gap-1 p-1.5 rounded-lg border transition-all ${
                  selectedBg === "custom"
                    ? "border-[#7C3AED]"
                    : "border-[#2A2A2A] hover:border-[#6B7280]"
                }`}
              >
                <div className="w-full h-7 rounded overflow-hidden relative">
                  <div className="w-full h-full" style={{ background: customColor }} />
                  <input
                    type="color"
                    value={customColor}
                    onChange={(e) => { setCustomColor(e.target.value); setSelectedBg("custom"); }}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                </div>
                <span className={`text-[9px] ${selectedBg === "custom" ? "text-[#A78BFA]" : "text-[#6B7280]"}`}>
                  Custom
                </span>
              </button>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={reset}
              className="flex-1 py-2 rounded-lg text-xs font-medium border border-[#2A2A2A] text-[#6B7280] hover:text-white hover:border-[#6B7280] transition-colors"
            >
              ↩ Redo
            </button>
            <button
              onClick={applyBackground}
              className="flex-1 py-2 rounded-lg text-xs font-semibold klyps-gradient text-white hover:opacity-90 transition-opacity"
            >
              ✓ Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
