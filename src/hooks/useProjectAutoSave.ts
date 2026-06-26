"use client";

import { useEffect, useRef, useState } from "react";
import type { VideoProject } from "@/types/editor";

const STORAGE_KEY = "klyps_autosave";

type SerializableClip = {
  name: string;
  duration: number;
  trimStart: number;
  trimEnd: number;
};

export type AutoSavedProject = {
  id: string;
  name: string;
  captions: VideoProject["captions"];
  textOverlays: VideoProject["textOverlays"];
  aspectRatio: VideoProject["aspectRatio"];
  targetPlatform: VideoProject["targetPlatform"];
  transitions: VideoProject["transitions"];
  audioEffects: VideoProject["audioEffects"];
  clips: SerializableClip[];
  savedAt: string;
};

export function saveProject(project: VideoProject) {
  try {
    const serializable: AutoSavedProject = {
      id: project.id,
      name: project.name,
      captions: project.captions,
      textOverlays: project.textOverlays,
      aspectRatio: project.aspectRatio,
      targetPlatform: project.targetPlatform,
      transitions: project.transitions,
      audioEffects: project.audioEffects,
      clips: project.clips.map((c) => ({
        name: c.name,
        duration: c.duration,
        trimStart: c.trimStart,
        trimEnd: c.trimEnd,
      })),
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    // localStorage can fail in private mode
  }
}

export function loadSavedProject(): AutoSavedProject | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AutoSavedProject;
  } catch {
    return null;
  }
}

export function clearSavedProject() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
}

export function useProjectAutoSave(project: VideoProject | null) {
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!project) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      saveProject(project);
      setSavedAt(new Date());
    }, 3000); // debounce 3s

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [project]);

  return { savedAt };
}
