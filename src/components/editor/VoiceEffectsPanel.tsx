"use client";

import type { AudioEffects, VideoProject } from "@/types/editor";

interface Props {
  project: VideoProject;
  onProjectChange: (p: VideoProject) => void;
}

const DEFAULT_EFFECTS: AudioEffects = {
  pitch: 0,
  echo: false,
  bassBoost: false,
  voiceEnhance: false,
};

const PITCH_STEPS = [-6, -4, -2, -1, 0, 1, 2, 4, 6];

export default function VoiceEffectsPanel({ project, onProjectChange }: Props) {
  const effects: AudioEffects = project.audioEffects ?? DEFAULT_EFFECTS;

  function update(patch: Partial<AudioEffects>) {
    onProjectChange({
      ...project,
      audioEffects: { ...effects, ...patch },
      updatedAt: new Date(),
    });
  }

  function reset() {
    onProjectChange({ ...project, audioEffects: DEFAULT_EFFECTS, updatedAt: new Date() });
  }

  const hasAnyEffect =
    effects.pitch !== 0 || effects.echo || effects.bassBoost || effects.voiceEnhance;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">Voice & Audio Effects</p>
        {hasAnyEffect && (
          <button onClick={reset} className="text-[10px] text-red-400 hover:text-red-300 transition-colors">
            Reset
          </button>
        )}
      </div>

      {/* Pitch */}
      <div>
        <p className="text-xs font-medium text-[#F9FAFB] mb-1.5">
          Pitch Shift <span className="text-[#6B7280] font-normal">({effects.pitch > 0 ? "+" : ""}{effects.pitch} semitones)</span>
        </p>
        <div className="flex gap-1 flex-wrap">
          {PITCH_STEPS.map((p) => (
            <button
              key={p}
              onClick={() => update({ pitch: p })}
              className={`px-2 py-1 rounded text-xs transition-colors ${
                effects.pitch === p
                  ? "bg-[#7C3AED]/30 text-[#A78BFA] border border-[#7C3AED]/50"
                  : "bg-[#1A1A1A] text-[#6B7280] border border-[#2A2A2A] hover:border-[#6B7280]"
              }`}
            >
              {p > 0 ? `+${p}` : p}
            </button>
          ))}
        </div>
        <p className="text-[10px] text-[#6B7280] mt-1">
          {effects.pitch < 0 ? "🎙️ Deeper voice" : effects.pitch > 0 ? "🎵 Higher pitch" : "Natural voice"}
        </p>
      </div>

      {/* Toggles */}
      <div className="flex flex-col gap-2">
        {[
          { key: "echo" as const,         icon: "🔊", label: "Echo / Reverb",    desc: "Adds depth and space to voice" },
          { key: "bassBoost" as const,     icon: "🎚️", label: "Bass Boost",       desc: "Boost low frequencies" },
          { key: "voiceEnhance" as const,  icon: "✨", label: "Voice Enhance",    desc: "Clarity boost for spoken word" },
        ].map(({ key, icon, label, desc }) => (
          <button
            key={key}
            onClick={() => update({ [key]: !effects[key] })}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all text-left ${
              effects[key]
                ? "border-[#7C3AED] bg-[#7C3AED]/10"
                : "border-[#2A2A2A] bg-[#1A1A1A] hover:border-[#6B7280]"
            }`}
          >
            <span className="text-lg">{icon}</span>
            <div className="flex-1">
              <p className={`text-xs font-medium ${effects[key] ? "text-[#A78BFA]" : "text-[#F9FAFB]"}`}>{label}</p>
              <p className="text-[10px] text-[#6B7280]">{desc}</p>
            </div>
            <div className={`w-8 h-4 rounded-full transition-colors relative ${effects[key] ? "bg-[#7C3AED]" : "bg-[#2A2A2A]"}`}>
              <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${effects[key] ? "left-4" : "left-0.5"}`} />
            </div>
          </button>
        ))}
      </div>

      <div className="p-3 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A]">
        <p className="text-[10px] text-[#6B7280]">
          Effects are applied during export via FFmpeg audio filters. Preview plays unmodified audio.
        </p>
      </div>
    </div>
  );
}
