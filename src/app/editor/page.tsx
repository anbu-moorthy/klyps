"use client";

import { useState, Suspense, lazy, useEffect, useRef } from "react";
import VideoUpload from "@/components/editor/VideoUpload";
import OnboardingModal from "@/components/OnboardingModal";
import ErrorBoundary from "@/components/ErrorBoundary";
import { EditorSkeleton } from "@/components/LoadingSkeleton";
import { useHistory } from "@/hooks/useHistory";
import { useProjectAutoSave, loadSavedProject, clearSavedProject } from "@/hooks/useProjectAutoSave";
import type { VideoProject } from "@/types/editor";

// Lazy-load the heavy editor (contains FFmpeg imports)
const VideoEditor = lazy(() => import("@/components/editor/VideoEditor"));

function EditorWithHistory({
  initial,
  onSaved,
}: {
  initial: VideoProject;
  onSaved: (at: Date) => void;
}) {
  const { current, push, undo, redo, canUndo, canRedo } = useHistory(initial);
  const { savedAt } = useProjectAutoSave(current);
  const prevSavedAt = useRef<Date | null>(null);

  useEffect(() => {
    if (savedAt && savedAt !== prevSavedAt.current) {
      prevSavedAt.current = savedAt;
      onSaved(savedAt);
    }
  }, [savedAt, onSaved]);

  return (
    <Suspense fallback={<EditorSkeleton />}>
      <VideoEditor
        project={current}
        onProjectChange={push}
        onUndo={undo}
        onRedo={redo}
        canUndo={canUndo}
        canRedo={canRedo}
      />
    </Suspense>
  );
}

export default function EditorPage() {
  const [project, setProject] = useState<VideoProject | null>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [restoreBanner, setRestoreBanner] = useState<{ savedAt: string; clipName: string } | null>(null);

  useEffect(() => {
    const saved = loadSavedProject();
    if (saved) {
      setRestoreBanner({ savedAt: saved.savedAt, clipName: saved.clips[0]?.name ?? "your video" });
    }
  }, []);

  function handleUpload(uploaded: VideoProject) {
    const saved = loadSavedProject();
    if (saved && saved.clips.length > 0) {
      const uploadedName = uploaded.clips[0]?.name;
      if (saved.clips.some((c) => c.name === uploadedName)) {
        setProject({
          ...uploaded,
          captions: saved.captions ?? uploaded.captions,
          textOverlays: saved.textOverlays ?? uploaded.textOverlays,
          aspectRatio: saved.aspectRatio ?? uploaded.aspectRatio,
          targetPlatform: saved.targetPlatform ?? uploaded.targetPlatform,
          transitions: saved.transitions,
          audioEffects: saved.audioEffects,
        });
        clearSavedProject();
        setRestoreBanner(null);
        return;
      }
    }
    setProject(uploaded);
    setRestoreBanner(null);
  }

  return (
    <div className="flex flex-col h-screen bg-[#0F0F0F]">
      <OnboardingModal />

      <header className="flex items-center justify-between px-4 py-3 border-b border-[#2A2A2A] shrink-0 gap-2">
        <a href="/" className="text-xl font-bold klyps-gradient-text shrink-0">Klyps</a>
        <p className="text-sm text-[#6B7280] truncate flex-1 text-center">
          {project ? project.name : "New Project"}
        </p>
        <div className="shrink-0 w-28 text-right">
          {savedAt && (
            <span className="text-[10px] text-[#3A3A3A]">
              Saved {savedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
        </div>
      </header>

      {/* Restore banner */}
      {restoreBanner && !project && (
        <div className="flex items-center gap-3 px-4 py-2 bg-[#7C3AED]/10 border-b border-[#7C3AED]/20 shrink-0">
          <span className="text-sm">💾</span>
          <p className="text-xs text-[#A78BFA] flex-1">
            Previous session found. Upload{" "}
            <span className="font-medium text-white">{restoreBanner.clipName}</span>{" "}
            again to restore your captions & settings.
          </p>
          <button
            onClick={() => { clearSavedProject(); setRestoreBanner(null); }}
            className="text-[10px] text-[#6B7280] hover:text-white transition-colors shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex-1 overflow-hidden">
        <ErrorBoundary>
          {!project ? (
            <VideoUpload onUpload={handleUpload} />
          ) : (
            <EditorWithHistory initial={project} onSaved={setSavedAt} />
          )}
        </ErrorBoundary>
      </div>
    </div>
  );
}
