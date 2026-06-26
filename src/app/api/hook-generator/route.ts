import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

export const maxDuration = 30;

interface HookRequest {
  transcript: string;
  platform: string;
  videoDuration: number;
  goal: string;
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY is not configured. Add it to .env.local." },
      { status: 503 }
    );
  }

  const body: HookRequest = await req.json();
  const { transcript, platform, videoDuration, goal } = body;

  const client = new Anthropic({ apiKey });

  const platformGuide: Record<string, string> = {
    tiktok:  "TikTok — fast, casual, Gen Z tone. Use slang, curiosity gaps, bold claims.",
    reels:   "Instagram Reels — aspirational, aesthetic, relatable. Mix emotion with value.",
    youtube: "YouTube Shorts — clear, direct, value-driven. State the benefit immediately.",
    custom:  "General social media — engaging, clear, scroll-stopping.",
  };

  const prompt = `You are an expert social media content strategist who specialises in viral video hooks.

VIDEO TRANSCRIPT:
"${transcript}"

Platform: ${platformGuide[platform] ?? platformGuide.custom}
Video duration: ${videoDuration.toFixed(0)}s
Goal: ${goal}

Generate 5 DIFFERENT opening hooks for the first 3 seconds of this video. Each hook should:
- Be 5-12 words max (short enough to read instantly)
- Create immediate curiosity, emotion, or value
- Match the platform tone
- Be varied in approach (question, bold claim, story tease, number, challenge)

Also generate:
- 3 caption options (1-3 sentences each, platform-native tone)
- 15 relevant hashtags (mix of niche + broad)
- 1 call-to-action for the end of the video

Respond ONLY with valid JSON (no markdown fences):
{
  "hooks": [
    { "text": "hook text here", "type": "question|claim|story|number|challenge", "emoji": "🔥" }
  ],
  "captions": ["caption 1", "caption 2", "caption 3"],
  "hashtags": ["hashtag1", "hashtag2"],
  "cta": "Call to action text"
}`;

  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    messages: [{ role: "user", content: prompt }],
  });

  const text = message.content[0].type === "text" ? message.content[0].text : "";
  const cleaned = text.replace(/^```(?:json)?\n?/i, "").replace(/\n?```$/i, "").trim();

  let result;
  try {
    result = JSON.parse(cleaned);
  } catch {
    return NextResponse.json({ error: "Failed to parse AI response.", raw: text }, { status: 500 });
  }

  return NextResponse.json(result);
}
