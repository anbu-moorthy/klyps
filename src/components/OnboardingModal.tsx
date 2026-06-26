"use client";

import { useState, useEffect } from "react";

const STEPS = [
  {
    icon: "🎬",
    title: "Upload your video",
    desc: "Drop any MP4, MOV, or WebM file up to 500MB. We handle the rest.",
  },
  {
    icon: "✂️",
    title: "Trim & edit on the timeline",
    desc: "Drag the handles to trim, click ✂️ to split, or use ⌘Z to undo anything.",
  },
  {
    icon: "🎨",
    title: "Add filters, text & stickers",
    desc: "12 filter presets, 5 color sliders, drag-and-drop text overlays, and 48 stickers.",
  },
  {
    icon: "🤖",
    title: "Let AI do the heavy lifting",
    desc: "Auto Captions, AI Auto-Edit, Background Removal, and Hook Generator — all in the AI tab.",
  },
  {
    icon: "⬇️",
    title: "Export & go viral",
    desc: "One click exports for TikTok, Reels, and YouTube Shorts. Your first 3 exports are free.",
  },
];

const STORAGE_KEY = "klyps_onboarding_done";

export default function OnboardingModal() {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (typeof window !== "undefined" && !localStorage.getItem(STORAGE_KEY)) {
      setVisible(true);
    }
  }, []);

  const dismiss = () => {
    localStorage.setItem(STORAGE_KEY, "1");
    setVisible(false);
  };

  if (!visible) return null;

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
      <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-2xl w-full max-w-sm overflow-hidden">
        {/* Progress dots */}
        <div className="flex gap-1.5 px-6 pt-5 justify-center">
          {STEPS.map((_, i) => (
            <button
              key={i}
              onClick={() => setStep(i)}
              className={`h-1.5 rounded-full transition-all ${
                i === step ? "w-6 bg-[#7C3AED]" : "w-1.5 bg-[#2A2A2A]"
              }`}
            />
          ))}
        </div>

        {/* Content */}
        <div className="px-6 py-8 flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 rounded-2xl klyps-gradient flex items-center justify-center text-3xl">
            {current.icon}
          </div>
          <h2 className="text-xl font-bold text-[#F9FAFB]">{current.title}</h2>
          <p className="text-sm text-[#6B7280] leading-relaxed">{current.desc}</p>
        </div>

        {/* Buttons */}
        <div className="px-6 pb-6 flex gap-3">
          <button
            onClick={dismiss}
            className="flex-1 py-2.5 rounded-full text-sm text-[#6B7280] border border-[#2A2A2A] hover:text-white hover:border-[#6B7280] transition-colors"
          >
            Skip
          </button>
          <button
            onClick={() => (isLast ? dismiss() : setStep((s) => s + 1))}
            className="flex-1 py-2.5 rounded-full text-sm font-semibold klyps-gradient text-white hover:opacity-90 transition-opacity"
          >
            {isLast ? "Let's go 🚀" : "Next →"}
          </button>
        </div>
      </div>
    </div>
  );
}
