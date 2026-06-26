import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

export const dynamic = "force-dynamic";

const VOICES = ["alloy", "echo", "fable", "onyx", "nova", "shimmer"] as const;

export async function POST(req: NextRequest) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "OpenAI not configured." }, { status: 503 });
  }

  let body: { text?: string; voice?: string; speed?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const { text, voice = "nova", speed = 1.0 } = body;
  if (!text || text.trim().length === 0) {
    return NextResponse.json({ error: "text is required." }, { status: 400 });
  }
  if (text.length > 4096) {
    return NextResponse.json({ error: "Text must be under 4096 characters." }, { status: 400 });
  }
  if (!VOICES.includes(voice as typeof VOICES[number])) {
    return NextResponse.json({ error: "Invalid voice." }, { status: 400 });
  }

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  try {
    const response = await openai.audio.speech.create({
      model: "tts-1",
      voice: voice as typeof VOICES[number],
      input: text,
      speed: Math.max(0.25, Math.min(4.0, speed)),
    });

    const arrayBuffer = await response.arrayBuffer();
    return new NextResponse(arrayBuffer, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Disposition": `attachment; filename="tts.mp3"`,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "TTS generation failed.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
