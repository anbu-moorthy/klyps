export type AspectRatio = "9:16" | "1:1" | "16:9" | "4:5";

export type Platform = "tiktok" | "reels" | "youtube" | "custom";

export interface VideoClip {
  id: string;
  file: File;
  url: string;
  name: string;
  duration: number;
  trimStart: number;
  trimEnd: number;
  thumbnail?: string;
}

export interface TextOverlay {
  id: string;
  text: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  fontWeight: "normal" | "bold";
  animation?: "none" | "fade-in" | "pop" | "slide-up" | "typewriter" | "glow" | "bounce";
  startTime: number;
  endTime: number;
}

export interface CaptionWord {
  word: string;
  start: number;
  end: number;
}

export interface Caption {
  id: string;
  text: string;
  startTime: number;
  endTime: number;
  words?: CaptionWord[];
  styled?: boolean;
}

export type CaptionStyle = "default" | "highlight" | "boxed" | "outline" | "neon";
export type CaptionPosition = "bottom" | "top" | "middle";

export interface CaptionSettings {
  style: CaptionStyle;
  position: CaptionPosition;
  fontSize: number;
  color: string;
  bgColor: string;
  bold: boolean;
  animation: "none" | "word-pop" | "karaoke";
}

export interface VideoProject {
  id: string;
  name: string;
  clips: VideoClip[];
  textOverlays: TextOverlay[];
  captions: Caption[];
  aspectRatio: AspectRatio;
  targetPlatform: Platform;
  music?: {
    file?: File;
    url?: string;
    name?: string;
    volume: number;
  };
  filter?: string;
  transitions?: ClipTransition[];
  audioEffects?: AudioEffects;
  createdAt: Date;
  updatedAt: Date;
}

export interface WatermarkOptions {
  text: string;
  color: "white" | "black";
  position: "top-left" | "top-right" | "bottom-left" | "bottom-right";
}

export interface ExportOptions {
  resolution: "720p" | "1080p" | "4k";
  format: "mp4" | "webm";
  includeWatermark: boolean;
  platform: Platform;
  watermark?: WatermarkOptions;
}

export type TransitionEffect = "none" | "fade" | "wipe-left" | "wipe-right" | "slide-left" | "slide-right" | "zoom";

export interface ClipTransition {
  afterClipId: string;
  effect: TransitionEffect;
  duration: number;
}

export interface AudioEffects {
  pitch: number;        // -6 to +6 semitones, 0 = off
  echo: boolean;
  bassBoost: boolean;
  voiceEnhance: boolean;
}

export interface TemplateConfig {
  id: string;
  name: string;
  description: string;
  category: "tiktok" | "reels" | "youtube" | "podcast" | "aesthetic";
  emoji: string;
  aspectRatio: AspectRatio;
  targetPlatform: Platform;
  filterId: string;
  captionSettings: CaptionSettings;
  tags: string[];
}
