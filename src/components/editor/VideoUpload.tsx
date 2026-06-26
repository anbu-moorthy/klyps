"use client";

import { useCallback, useState } from "react";
import { generateId } from "@/lib/utils";
import type { VideoProject } from "@/types/editor";

interface Props {
  onUpload: (project: VideoProject) => void;
}

export default function VideoUpload({ onUpload }: Props) {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith("video/")) {
        setError("Please upload a video file (MP4, MOV, WebM).");
        return;
      }
      if (file.size > 500 * 1024 * 1024) {
        setError("File too large. Max 500MB.");
        return;
      }

      setIsLoading(true);
      setError(null);

      const url = URL.createObjectURL(file);

      const video = document.createElement("video");
      video.src = url;
      await new Promise<void>((resolve) => {
        video.onloadedmetadata = () => resolve();
      });

      const clip = {
        id: generateId(),
        file,
        url,
        name: file.name,
        duration: video.duration,
        trimStart: 0,
        trimEnd: video.duration,
      };

      const project: VideoProject = {
        id: generateId(),
        name: file.name.replace(/\.[^.]+$/, ""),
        clips: [clip],
        textOverlays: [],
        captions: [],
        aspectRatio: "9:16",
        targetPlatform: "tiktok",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      setIsLoading(false);
      onUpload(project);
    },
    [onUpload]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [processFile]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) processFile(file);
    },
    [processFile]
  );

  return (
    <div className="flex flex-col items-center justify-center h-full px-6">
      <label
        htmlFor="video-upload"
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`
          flex flex-col items-center justify-center w-full max-w-xl h-72 rounded-2xl border-2 border-dashed cursor-pointer transition-all
          ${isDragging
            ? "border-[#7C3AED] bg-[#7C3AED]/10"
            : "border-[#2A2A2A] bg-[#1A1A1A] hover:border-[#7C3AED]/50 hover:bg-[#1A1A1A]"
          }
        `}
      >
        {isLoading ? (
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 rounded-full border-2 border-[#7C3AED] border-t-transparent animate-spin" />
            <p className="text-sm text-[#6B7280]">Processing video...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 text-center px-6">
            <div className="w-14 h-14 rounded-2xl klyps-gradient flex items-center justify-center text-2xl">
              🎬
            </div>
            <p className="font-semibold text-[#F9FAFB]">Drop your video here</p>
            <p className="text-sm text-[#6B7280]">or click to browse · MP4, MOV, WebM · max 500MB</p>
            <span className="px-4 py-2 rounded-full text-sm font-medium klyps-gradient text-white mt-1">
              Choose Video
            </span>
          </div>
        )}
        <input
          id="video-upload"
          type="file"
          accept="video/*"
          className="hidden"
          onChange={handleFileInput}
        />
      </label>

      {error && (
        <p className="mt-4 text-sm text-red-400 bg-red-400/10 px-4 py-2 rounded-lg">{error}</p>
      )}

      <p className="mt-8 text-xs text-[#6B7280] text-center max-w-sm">
        Free plan: 3 exports/month · 720p · watermark included.{" "}
        <a href="#pricing" className="text-[#A78BFA] hover:underline">Upgrade to Pro</a> for 4K & AI features.
      </p>
    </div>
  );
}
