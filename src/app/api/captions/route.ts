import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY is not configured. Add it to .env.local to enable auto captions." },
      { status: 503 }
    );
  }

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const language = (formData.get("language") as string) || "en";

  if (!file) {
    return NextResponse.json({ error: "No audio file provided." }, { status: 400 });
  }

  // 25MB limit (Whisper API max)
  if (file.size > 25 * 1024 * 1024) {
    return NextResponse.json({ error: "File too large. Max 25MB for captions." }, { status: 400 });
  }

  const client = new OpenAI({ apiKey });

  try {
    const transcription = await client.audio.transcriptions.create({
      file,
      model: "whisper-1",
      response_format: "verbose_json",
      timestamp_granularities: ["segment", "word"],
      language: language === "auto" ? undefined : language,
    });

    const captions = (transcription.segments ?? []).map((seg, i) => ({
      id: `cap_${i}`,
      text: seg.text.trim(),
      startTime: seg.start,
      endTime: seg.end,
      words: (transcription.words ?? [])
        .filter((w) => w.start >= seg.start && w.end <= seg.end + 0.05)
        .map((w) => ({ word: w.word, start: w.start, end: w.end })),
    }));

    return NextResponse.json({ captions, language: transcription.language });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Transcription failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
