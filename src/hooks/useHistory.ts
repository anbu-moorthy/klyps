"use client";

import { useState, useCallback } from "react";
import type { VideoProject } from "@/types/editor";

export function useHistory(initial: VideoProject) {
  const [history, setHistory] = useState<VideoProject[]>([initial]);
  const [index, setIndex] = useState(0);

  const current = history[index];

  const push = useCallback((next: VideoProject) => {
    setHistory((h) => [...h.slice(0, index + 1), next]);
    setIndex((i) => i + 1);
  }, [index]);

  const undo = useCallback(() => {
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  const redo = useCallback(() => {
    setIndex((i) => Math.min(history.length - 1, i + 1));
  }, [history.length]);

  const canUndo = index > 0;
  const canRedo = index < history.length - 1;

  return { current, push, undo, redo, canUndo, canRedo };
}
