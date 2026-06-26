"use client";

import { useCallback, useRef, useState } from "react";

const TTS_VOICES = [
  { id: "nova",    label: "Nova",    desc: "Warm & friendly" },
  { id: "alloy",   label: "Alloy",   desc: "Neutral & clear" },
  { id: "echo",    label: "Echo",    desc: "Deep & smooth" },
  { id: "fable",   label: "Fable",   desc: "Expressive" },
  { id: "onyx",    label: "Onyx",    desc: "Rich & authoritative" },
  { id: "shimmer", label: "Shimmer", desc: "Bright & energetic" },
];

interface MusicTrack {
  name: string;
  url: string;
  duration: string;
  genre: string;
}

const FREE_TRACKS: MusicTrack[] = [
  { name: "Upbeat Energy", url: "", duration: "2:30", genre: "Pop" },
  { name: "Chill Lofi Beats", url: "", duration: "3:12", genre: "Lo-Fi" },
  { name: "Epic Cinematic", url: "", duration: "1:45", genre: "Cinematic" },
  { name: "Trap Vibes", url: "", duration: "2:05", genre: "Hip-Hop" },
  { name: "Acoustic Morning", url: "", duration: "2:50", genre: "Acoustic" },
  { name: "Dance Floor", url: "", duration: "3:00", genre: "Electronic" },
];

interface MusicState {
  file?: File;
  url?: string;
  name?: string;
  volume: number;
}

interface Props {
  music?: MusicState;
  onMusicChange: (music: MusicState | undefined) => void;
}

export default function MusicPanel({ music, onMusicChange }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [previewTrack, setPreviewTrack] = useState<string | null>(null);
  const [ttsText, setTtsText] = useState("");
  const [ttsVoice, setTtsVoice] = useState("nova");
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);

  const handleFileUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      onMusicChange({ file, url, name: file.name, volume: music?.volume ?? 0.8 });
    },
    [music, onMusicChange]
  );

  const selectFreeTrack = useCallback(
    (track: MusicTrack) => {
      onMusicChange({ name: track.name, volume: music?.volume ?? 0.8 });
    },
    [music, onMusicChange]
  );

  const removeMusic = useCallback(() => {
    onMusicChange(undefined);
  }, [onMusicChange]);

  const generateTTS = useCallback(async () => {
    if (!ttsText.trim()) return;
    setTtsLoading(true);
    setTtsError(null);
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: ttsText, voice: ttsVoice }),
      });
      if (!res.ok) {
        const { error } = await res.json();
        throw new Error(error ?? "TTS failed");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      onMusicChange({ url, name: `Voiceover (${ttsVoice})`, volume: music?.volume ?? 0.9 });
    } catch (err) {
      setTtsError(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setTtsLoading(false);
    }
  }, [ttsText, ttsVoice, music, onMusicChange]);

  const setVolume = useCallback(
    (v: number) => {
      if (!music) return;
      onMusicChange({ ...music, volume: v });
    },
    [music, onMusicChange]
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Current music */}
      {music ? (
        <div className="flex flex-col gap-2 p-3 rounded-xl bg-[#7C3AED]/10 border border-[#7C3AED]/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-lg">🎵</span>
              <div>
                <p className="text-xs font-medium text-[#A78BFA] truncate max-w-[130px]">
                  {music.name ?? "Custom track"}
                </p>
                <p className="text-[10px] text-[#6B7280]">Added</p>
              </div>
            </div>
            <button
              onClick={removeMusic}
              className="text-xs text-red-400 hover:text-red-300 transition-colors"
            >
              Remove
            </button>
          </div>

          {/* Volume slider */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#6B7280]">🔉</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={music.volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="flex-1 h-1 accent-[#7C3AED]"
            />
            <span className="text-xs text-[#6B7280] tabular-nums w-8 text-right">
              {Math.round(music.volume * 100)}%
            </span>
          </div>
        </div>
      ) : (
        <p className="text-xs text-[#6B7280]">No music added. Upload your own or pick a free track below.</p>
      )}

      {/* Upload own music */}
      <div>
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-2">Upload Music</p>
        <button
          onClick={() => fileRef.current?.click()}
          className="w-full px-4 py-2.5 rounded-lg border border-dashed border-[#2A2A2A] text-xs text-[#6B7280] hover:border-[#7C3AED]/50 hover:text-[#A78BFA] transition-colors flex items-center justify-center gap-2"
        >
          🎵 Choose audio file (MP3, AAC, WAV)
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={handleFileUpload}
        />
      </div>

      {/* Free tracks library */}
      <div>
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-2">Free Tracks</p>
        <div className="flex flex-col gap-1">
          {FREE_TRACKS.map((track) => {
            const isActive = music?.name === track.name;
            return (
              <button
                key={track.name}
                onClick={() => selectFreeTrack(track)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-colors ${
                  isActive
                    ? "bg-[#7C3AED]/20 text-[#A78BFA] border border-[#7C3AED]/40"
                    : "text-[#6B7280] hover:bg-[#2A2A2A]"
                }`}
              >
                <span className="text-base">{isActive ? "▶️" : "▷"}</span>
                <div className="flex-1 text-left">
                  <p className={`font-medium ${isActive ? "text-[#A78BFA]" : "text-[#F9FAFB]"}`}>
                    {track.name}
                  </p>
                  <p className="text-[#6B7280]">{track.genre}</p>
                </div>
                <span className="tabular-nums opacity-60">{track.duration}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Text-to-Speech */}
      <div className="border-t border-[#2A2A2A] pt-3 flex flex-col gap-2">
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">AI Voiceover (TTS)</p>
        <textarea
          value={ttsText}
          onChange={(e) => setTtsText(e.target.value)}
          rows={3}
          maxLength={4096}
          placeholder="Type your script here..."
          className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-3 py-2 text-xs text-white resize-none focus:outline-none focus:border-[#7C3AED]"
        />
        <div className="flex flex-wrap gap-1">
          {TTS_VOICES.map((v) => (
            <button
              key={v.id}
              onClick={() => setTtsVoice(v.id)}
              className={`px-2 py-1 rounded text-[10px] transition-colors ${
                ttsVoice === v.id
                  ? "bg-[#7C3AED]/30 text-[#A78BFA] border border-[#7C3AED]/50"
                  : "bg-[#1A1A1A] text-[#6B7280] border border-[#2A2A2A] hover:border-[#6B7280]"
              }`}
              title={v.desc}
            >
              {v.label}
            </button>
          ))}
        </div>
        {ttsError && <p className="text-[10px] text-red-400">{ttsError}</p>}
        <button
          onClick={generateTTS}
          disabled={ttsLoading || !ttsText.trim()}
          className="w-full py-2 rounded-lg text-xs font-semibold klyps-gradient text-white hover:opacity-90 transition-opacity disabled:opacity-40 flex items-center justify-center gap-2"
        >
          {ttsLoading ? (
            <><span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" /> Generating...</>
          ) : "🎙️ Generate Voiceover"}
        </button>
      </div>

      <p className="text-xs text-[#3A3A3A]">
        Music is mixed during export. All free tracks are royalty-free for social media use.
      </p>

      <audio ref={audioRef} className="hidden" />
    </div>
  );
}
