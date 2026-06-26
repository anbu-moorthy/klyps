import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";
import type { VideoProject, ExportOptions, ClipTransition } from "@/types/editor";
import type { ColorAdjustments } from "@/lib/filters";
import { XFADE_MAP } from "@/components/editor/TransitionsPanel";

let ffmpegInstance: FFmpeg | null = null;

async function getFFmpeg(): Promise<FFmpeg> {
  if (ffmpegInstance) return ffmpegInstance;
  const ffmpeg = new FFmpeg();
  const baseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";
  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
  });
  ffmpegInstance = ffmpeg;
  return ffmpeg;
}

export interface ExportProgress {
  stage: "loading" | "processing" | "encoding" | "done" | "error";
  percent: number;
  message: string;
}

export async function exportVideo(
  project: VideoProject,
  options: ExportOptions,
  adjustments: ColorAdjustments,
  filterStyle: string,
  onProgress: (p: ExportProgress) => void
): Promise<Blob> {
  onProgress({ stage: "loading", percent: 5, message: "Loading video engine..." });

  const ffmpeg = await getFFmpeg();

  onProgress({ stage: "processing", percent: 15, message: "Reading video file(s)..." });

  // Write all clip files
  for (let i = 0; i < project.clips.length; i++) {
    await ffmpeg.writeFile(`input${i}.mp4`, await fetchFile(project.clips[i].file));
  }

  onProgress({ stage: "processing", percent: 30, message: "Applying edits..." });

  const resMap = { "720p": 720, "1080p": 1080, "4k": 2160 };
  const targetHeight = resMap[options.resolution];

  const ratioMap: Record<string, string> = {
    "9:16": `iw*9/16:ih`,
    "1:1": `min(iw\\,ih):min(iw\\,ih)`,
    "16:9": `iw:iw*9/16`,
    "4:5": `iw*4/5:ih`,
  };
  const cropFilter = ratioMap[project.aspectRatio] ?? "iw:ih";

  const eq = [
    `brightness=${(adjustments.brightness - 1) * 0.5}`,
    `contrast=${adjustments.contrast}`,
    `saturation=${adjustments.saturation}`,
  ].join(":");

  const wm = options.watermark ?? { text: "Klyps", color: "white", position: "top-left" };
  const wmColor = wm.color === "black" ? "black@0.6" : "white@0.5";
  const wmPos = {
    "top-left":     "x=10:y=10",
    "top-right":    "x=w-tw-10:y=10",
    "bottom-left":  "x=10:y=h-th-10",
    "bottom-right": "x=w-tw-10:y=h-th-10",
  }[wm.position];
  const watermark = options.includeWatermark
    ? `,drawtext=text='${wm.text.replace(/'/g, "\\'")}':fontcolor=${wmColor}:fontsize=24:${wmPos}`
    : "";

  onProgress({ stage: "encoding", percent: 50, message: "Encoding video..." });

  const outputFile = `output.${options.format}`;
  const codec = options.format === "webm" ? "libvpx-vp9" : "libx264";
  const crf = options.resolution === "4k" ? "20" : "23";

  ffmpeg.on("progress", ({ progress }) => {
    onProgress({
      stage: "encoding",
      percent: 50 + Math.round(progress * 45),
      message: `Encoding... ${Math.round(progress * 100)}%`,
    });
  });

  let ffmpegArgs: string[];

  if (project.clips.length === 1) {
    const clip = project.clips[0];
    const vf = [
      `trim=start=${clip.trimStart}:end=${clip.trimEnd}`,
      `setpts=PTS-STARTPTS`,
      `crop=${cropFilter}`,
      `scale=-2:${targetHeight}`,
      `eq=${eq}`,
    ].join(",") + watermark;

    ffmpegArgs = [
      "-i", "input0.mp4",
      "-vf", vf,
      "-c:v", codec,
      "-preset", "fast",
      "-crf", crf,
      "-c:a", "aac",
      "-b:a", "128k",
      "-movflags", "+faststart",
      "-y", outputFile,
    ];
  } else {
    // Multi-clip: per-clip processing + concat or xfade transitions
    const transitions: ClipTransition[] = project.transitions ?? [];

    const perClipFilters = project.clips.map((clip, i) =>
      `[${i}:v]trim=start=${clip.trimStart}:end=${clip.trimEnd},setpts=PTS-STARTPTS,crop=${cropFilter},scale=-2:${targetHeight},eq=${eq}${watermark}[v${i}]`
    );

    let concatSection: string;
    const hasTransitions = transitions.some((t) => t.effect !== "none");

    if (!hasTransitions) {
      const concatInputs = project.clips.map((_, i) => `[v${i}]`).join("");
      concatSection = `${concatInputs}concat=n=${project.clips.length}:v=1:a=0[vout]`;
    } else {
      // Build xfade chain
      const chainParts: string[] = [];
      let prevLabel = "v0";
      let timeOffset = 0;

      for (let i = 0; i < project.clips.length - 1; i++) {
        const clip = project.clips[i];
        const clipDur = clip.trimEnd - clip.trimStart;
        const trans = transitions.find((t) => t.afterClipId === clip.id);
        const effect = trans?.effect ?? "none";
        const dur = trans?.duration ?? 0.5;
        const xfaceEffect = XFADE_MAP[effect] ?? "fade";

        timeOffset += clipDur - (effect !== "none" ? dur : 0);
        const outLabel = i === project.clips.length - 2 ? "vout" : `xf${i}`;

        if (effect === "none") {
          // No transition for this gap — use concat later, just chain
          chainParts.push(`[${prevLabel}][v${i + 1}]concat=n=2:v=1:a=0[${outLabel}]`);
        } else {
          chainParts.push(
            `[${prevLabel}][v${i + 1}]xfade=transition=${xfaceEffect}:duration=${dur}:offset=${timeOffset.toFixed(3)}[${outLabel}]`
          );
        }
        prevLabel = outLabel;
      }
      concatSection = chainParts.join(";");
    }

    const filterComplex = [...perClipFilters, concatSection].join(";");
    const inputs = project.clips.flatMap((_, i) => ["-i", `input${i}.mp4`]);

    // Build audio filter if effects are set
    const audioEffects = project.audioEffects;
    const audioFilters: string[] = [];
    if (audioEffects?.pitch && audioEffects.pitch !== 0) {
      const rate = Math.pow(2, audioEffects.pitch / 12);
      audioFilters.push(`asetrate=44100*${rate.toFixed(4)},aresample=44100`);
    }
    if (audioEffects?.echo) audioFilters.push("aecho=0.8:0.88:60:0.4");
    if (audioEffects?.bassBoost) audioFilters.push("bass=g=6");
    if (audioEffects?.voiceEnhance) audioFilters.push("highpass=f=80,lowpass=f=8000");

    ffmpegArgs = [
      ...inputs,
      "-filter_complex", filterComplex,
      "-map", "[vout]",
      ...(audioFilters.length ? ["-af", audioFilters.join(",")] : ["-an"]),
      "-c:v", codec,
      "-preset", "fast",
      "-crf", crf,
      "-movflags", "+faststart",
      "-y", outputFile,
    ];
  }

  // Apply audio effects for single-clip export
  if (project.clips.length === 1 && project.audioEffects) {
    const ae = project.audioEffects;
    const af: string[] = [];
    if (ae.pitch !== 0) {
      const rate = Math.pow(2, ae.pitch / 12);
      af.push(`asetrate=44100*${rate.toFixed(4)},aresample=44100`);
    }
    if (ae.echo) af.push("aecho=0.8:0.88:60:0.4");
    if (ae.bassBoost) af.push("bass=g=6");
    if (ae.voiceEnhance) af.push("highpass=f=80,lowpass=f=8000");
    if (af.length) {
      const afIdx = ffmpegArgs.indexOf("-c:a");
      if (afIdx !== -1) ffmpegArgs.splice(afIdx, 0, "-af", af.join(","));
    }
  }

  await ffmpeg.exec(ffmpegArgs);

  onProgress({ stage: "done", percent: 98, message: "Finalizing..." });

  const data = await ffmpeg.readFile(outputFile);
  const mimeType = options.format === "webm" ? "video/webm" : "video/mp4";
  const uint8 = data instanceof Uint8Array ? data : new TextEncoder().encode(data as string);
  // copy into a guaranteed plain ArrayBuffer (avoids SharedArrayBuffer Blob issue)
  const plainBuf = new ArrayBuffer(uint8.byteLength);
  new Uint8Array(plainBuf).set(uint8);
  const blob = new Blob([plainBuf], { type: mimeType });

  onProgress({ stage: "done", percent: 100, message: "Export complete!" });
  return blob;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
