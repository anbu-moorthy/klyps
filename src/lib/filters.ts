export interface FilterPreset {
  id: string;
  label: string;
  emoji: string;
  style: string;
  adjustments: ColorAdjustments;
}

export interface ColorAdjustments {
  brightness: number;   // 0.5 – 1.5  (1 = normal)
  contrast: number;     // 0.5 – 2.0
  saturation: number;   // 0 – 2.0
  warmth: number;       // -50 – 50 (hue rotate degrees)
  sharpness: number;    // 0 – 2 (contrast proxy)
  vignette: number;     // 0 – 1
}

export const DEFAULT_ADJUSTMENTS: ColorAdjustments = {
  brightness: 1,
  contrast: 1,
  saturation: 1,
  warmth: 0,
  sharpness: 1,
  vignette: 0,
};

export const FILTER_PRESETS: FilterPreset[] = [
  {
    id: "none",
    label: "Original",
    emoji: "🎞",
    style: "",
    adjustments: DEFAULT_ADJUSTMENTS,
  },
  {
    id: "cinematic",
    label: "Cinematic",
    emoji: "🎬",
    style: "contrast(1.15) saturate(0.8) brightness(0.92)",
    adjustments: { brightness: 0.92, contrast: 1.15, saturation: 0.8, warmth: 0, sharpness: 1.1, vignette: 0.4 },
  },
  {
    id: "vibrant",
    label: "Vibrant",
    emoji: "🌈",
    style: "saturate(1.5) contrast(1.1) brightness(1.05)",
    adjustments: { brightness: 1.05, contrast: 1.1, saturation: 1.5, warmth: 5, sharpness: 1, vignette: 0 },
  },
  {
    id: "vintage",
    label: "Vintage",
    emoji: "📷",
    style: "sepia(0.4) contrast(0.9) brightness(1.05) saturate(0.9)",
    adjustments: { brightness: 1.05, contrast: 0.9, saturation: 0.9, warmth: -10, sharpness: 0.9, vignette: 0.5 },
  },
  {
    id: "cool",
    label: "Cool",
    emoji: "🧊",
    style: "hue-rotate(20deg) saturate(1.1) brightness(1.02)",
    adjustments: { brightness: 1.02, contrast: 1, saturation: 1.1, warmth: 20, sharpness: 1, vignette: 0 },
  },
  {
    id: "warm",
    label: "Warm",
    emoji: "🌅",
    style: "hue-rotate(-15deg) saturate(1.2) brightness(1.05)",
    adjustments: { brightness: 1.05, contrast: 1, saturation: 1.2, warmth: -15, sharpness: 1, vignette: 0.2 },
  },
  {
    id: "bw",
    label: "B&W",
    emoji: "⬛",
    style: "grayscale(1) contrast(1.1)",
    adjustments: { brightness: 1, contrast: 1.1, saturation: 0, warmth: 0, sharpness: 1.1, vignette: 0.3 },
  },
  {
    id: "dramatic",
    label: "Dramatic",
    emoji: "🌑",
    style: "contrast(1.4) brightness(0.85) saturate(1.1)",
    adjustments: { brightness: 0.85, contrast: 1.4, saturation: 1.1, warmth: 0, sharpness: 1.2, vignette: 0.6 },
  },
  {
    id: "golden",
    label: "Golden",
    emoji: "✨",
    style: "sepia(0.2) saturate(1.3) brightness(1.08) hue-rotate(-10deg)",
    adjustments: { brightness: 1.08, contrast: 1, saturation: 1.3, warmth: -10, sharpness: 1, vignette: 0.2 },
  },
  {
    id: "fade",
    label: "Fade",
    emoji: "🌫",
    style: "contrast(0.85) brightness(1.1) saturate(0.8)",
    adjustments: { brightness: 1.1, contrast: 0.85, saturation: 0.8, warmth: 0, sharpness: 0.9, vignette: 0 },
  },
  {
    id: "neon",
    label: "Neon",
    emoji: "💜",
    style: "saturate(1.8) contrast(1.2) brightness(1.0) hue-rotate(270deg)",
    adjustments: { brightness: 1, contrast: 1.2, saturation: 1.8, warmth: 270, sharpness: 1.1, vignette: 0.4 },
  },
  {
    id: "matte",
    label: "Matte",
    emoji: "🎭",
    style: "contrast(0.9) brightness(1.05) saturate(0.75)",
    adjustments: { brightness: 1.05, contrast: 0.9, saturation: 0.75, warmth: 5, sharpness: 0.9, vignette: 0.1 },
  },
];

export const TRANSITIONS = [
  { id: "none", label: "None", emoji: "⬜" },
  { id: "fade", label: "Fade", emoji: "🌫" },
  { id: "slide-left", label: "Slide Left", emoji: "⬅️" },
  { id: "slide-right", label: "Slide Right", emoji: "➡️" },
  { id: "zoom-in", label: "Zoom In", emoji: "🔍" },
  { id: "zoom-out", label: "Zoom Out", emoji: "🔎" },
];

export function buildFilterStyle(adj: ColorAdjustments): string {
  const parts: string[] = [];
  if (adj.brightness !== 1) parts.push(`brightness(${adj.brightness})`);
  if (adj.contrast !== 1) parts.push(`contrast(${adj.contrast})`);
  if (adj.saturation !== 1) parts.push(`saturate(${adj.saturation})`);
  if (adj.warmth !== 0) parts.push(`hue-rotate(${adj.warmth}deg)`);
  return parts.join(" ");
}
