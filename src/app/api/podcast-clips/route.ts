import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "OpenAI not configured." }, { status: 503 });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "Anthropic not configured." }, { status: 503 });
  }

  const formData = await req.formData();
  const videoFile = formData.get("video") as File | null;
  const numClips = parseInt((formData.get("numClips") as string) ?? "5");
  const clipDuration = parseInt((formData.get("clipDuration") as string) ?? "60");
  const platform = (formData.get("platform") as string) ?? "tiktok";

  if (!videoFile) {
    return NextResponse.json({ error: "No video file provided." }, { status: 400 });
  }

  // Step 1: Transcribe with Whisper
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const transcription = await openai.audio.transcriptions.create({
    file: videoFile,
    model: "whisper-1",
    response_format: "verbose_json",
    timestamp_granularities: ["segment"],
  });

  const segments = (transcription as { segments?: { id: number; text: string; start: number; end: number }[] }).segments ?? [];
  if (!segments.length) {
    return NextResponse.json({ error: "No speech detected in video." }, { status: 422 });
  }

  const totalDuration = segments[segments.length - 1].end;

  // Step 2: Claude picks best clips
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const platformTips: Record<string, string> = {
    tiktok: "TikTok — hook in first 2 seconds, high energy, relatable",
    reels: "Instagram Reels — visually engaging, emotional, concise",
    youtube: "YouTube Shorts — educational or entertaining, clear value",
  };

  const prompt = `You are an expert podcast editor who specialises in turning long-form content into viral short clips.

VIDEO TRANSCRIPT (${Math.round(totalDuration)}s total):
${segments.map((s) => `[${s.start.toFixed(1)}s - ${s.end.toFixed(1)}s] ${s.text}`).join("\n")}

TASK: Find the ${numClips} best standalone clips of approximately ${clipDuration} seconds each, optimised for ${platformTips[platform] ?? platform}.

Each clip must:
- Stand alone without context (viewers haven't seen the rest)
- Have a strong opening hook in the first 3 seconds
- End at a natural pause or conclusion
- Be approximately ${clipDuration}s (±15s is fine)
- Not overlap with other selected clips

Respond ONLY with valid JSON (no markdown):
{
  "clips": [
    {
      "rank": 1,
      "title": "Catchy title for this clip",
      "startTime": 12.5,
      "endTime": 72.0,
      "hook": "First sentence of the clip that acts as the hook",
      "reason": "Why this is a great clip",
      "viralScore": 85
    }
  ]
}`;

  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2048,
    messages: [{ role: "user", content: prompt }],
  });

  const raw = message.content[0].type === "text" ? message.content[0].text : "";
  const cleaned = raw.replace(/^```(?:json)?\n?/i, "").replace(/\n?```$/i, "").trim();

  let result: { clips: { rank: number; title: string; startTime: number; endTime: number; hook: string; reason: string; viralScore: number }[] };
  try {
    result = JSON.parse(cleaned);
  } catch {
    return NextResponse.json({ error: "Failed to parse AI response.", raw }, { status: 500 });
  }

  return NextResponse.json({
    clips: result.clips,
    totalDuration,
    transcript: segments.map((s) => ({ text: s.text, start: s.start, end: s.end })),
  });
}
