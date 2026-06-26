import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "Anthropic not configured." }, { status: 503 });
  }

  const body = await req.json();
  const { transcript, platform, duration, title } = body as {
    transcript: string;
    platform: string;
    duration: number;
    title?: string;
  };

  if (!transcript?.trim()) {
    return NextResponse.json({ error: "transcript is required." }, { status: 400 });
  }

  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const prompt = `You are a viral content strategist. Analyse this ${platform} video and give it a viral potential score.

VIDEO INFO:
- Title: ${title ?? "Untitled"}
- Platform: ${platform}
- Duration: ${Math.round(duration)}s
- Transcript: "${transcript.slice(0, 2000)}"

Score it across 5 dimensions (0-100 each):
1. Hook strength (first 3 seconds — does it stop the scroll?)
2. Retention (will viewers watch to the end?)
3. Shareability (will people send this to friends?)
4. CTA clarity (is there a clear call to action or next step?)
5. Platform fit (is this the right format and length for ${platform}?)

Also give:
- Overall viral score (weighted average)
- Top 3 specific improvement suggestions

Respond ONLY with valid JSON (no markdown):
{
  "overall": 72,
  "breakdown": {
    "hook": 65,
    "retention": 78,
    "shareability": 70,
    "cta": 60,
    "platformFit": 85
  },
  "suggestions": [
    "Start with a bolder question or shocking statement in the first 2 seconds",
    "Add captions — 85% of social media is watched without sound",
    "End with a stronger CTA asking viewers to follow for part 2"
  ],
  "verdict": "Good content, weak hook. Fix the opening and this could hit 50k+ views."
}`;

  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    messages: [{ role: "user", content: prompt }],
  });

  const raw = message.content[0].type === "text" ? message.content[0].text : "";
  const cleaned = raw.replace(/^```(?:json)?\n?/i, "").replace(/\n?```$/i, "").trim();

  try {
    return NextResponse.json(JSON.parse(cleaned));
  } catch {
    return NextResponse.json({ error: "Failed to parse AI response.", raw }, { status: 500 });
  }
}
