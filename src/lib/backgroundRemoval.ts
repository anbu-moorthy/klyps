/**
 * Client-side: capture a frame from a video element at a given time,
 * send it to the /api/background-remove endpoint, and return the
 * transparent PNG as a data URL.
 */
export async function removeBackground(
  videoEl: HTMLVideoElement,
  atTime?: number
): Promise<string> {
  // Seek to target time
  const seekTime = atTime ?? videoEl.currentTime;
  await new Promise<void>((resolve) => {
    videoEl.currentTime = seekTime;
    const onSeeked = () => { videoEl.removeEventListener("seeked", onSeeked); resolve(); };
    videoEl.addEventListener("seeked", onSeeked);
  });

  // Draw frame to canvas
  const canvas = document.createElement("canvas");
  canvas.width = videoEl.videoWidth || 640;
  canvas.height = videoEl.videoHeight || 360;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

  // Canvas → Blob → File
  const blob = await new Promise<Blob>((res) =>
    canvas.toBlob((b) => res(b!), "image/jpeg", 0.92)
  );
  const file = new File([blob], "frame.jpg", { type: "image/jpeg" });

  // Call API
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch("/api/background-remove", {
    method: "POST",
    body: formData,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Background removal failed");
  return data.image as string;
}

export type BackgroundType = "transparent" | "color" | "gradient" | "blur" | "image";

export interface BackgroundConfig {
  type: BackgroundType;
  color?: string;
  gradientFrom?: string;
  gradientTo?: string;
  imageUrl?: string;
}

export const BG_PRESETS: { id: string; label: string; config: BackgroundConfig; preview: string }[] = [
  {
    id: "transparent",
    label: "Transparent",
    config: { type: "transparent" },
    preview: "checkerboard",
  },
  {
    id: "black",
    label: "Black",
    config: { type: "color", color: "#000000" },
    preview: "#000000",
  },
  {
    id: "white",
    label: "White",
    config: { type: "color", color: "#FFFFFF" },
    preview: "#FFFFFF",
  },
  {
    id: "klyps",
    label: "Klyps",
    config: { type: "gradient", gradientFrom: "#7C3AED", gradientTo: "#EC4899" },
    preview: "gradient:7C3AED:EC4899",
  },
  {
    id: "ocean",
    label: "Ocean",
    config: { type: "gradient", gradientFrom: "#0EA5E9", gradientTo: "#6366F1" },
    preview: "gradient:0EA5E9:6366F1",
  },
  {
    id: "sunset",
    label: "Sunset",
    config: { type: "gradient", gradientFrom: "#F97316", gradientTo: "#EC4899" },
    preview: "gradient:F97316:EC4899",
  },
  {
    id: "forest",
    label: "Forest",
    config: { type: "color", color: "#14532D" },
    preview: "#14532D",
  },
  {
    id: "navy",
    label: "Navy",
    config: { type: "color", color: "#1E3A5F" },
    preview: "#1E3A5F",
  },
];
