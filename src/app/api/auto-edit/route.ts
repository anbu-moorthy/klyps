import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

export const maxDuration = 60;

interface Segment {
  id: string;
  text: string;
  startTime: number;
  endTime: number;
}

interface AutoEditRequest {
  segments: Segment[];
  totalDuration: number;
  targetDuration: number; // seconds: 15, 30, 60
  goal: string;           // "viral", "informative", "emotional", "funny"
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY is not configured. Add it to .env.local." },
      { status: 503 }
    );
  }

  const body: AutoEditRequest = await req.json();
  const { segments, totalDuration, targetDuration, goal } = body;

  if (!segments?.length) {
    return NextResponse.json({ error: "No transcript segments provided." }, { status: 400 });
  }

  const client = new Anthropic({ apiKey });

  const goalDescriptions: Record<string, string> = {
    viral:       "maximum shareability — strong hooks, surprising moments, high energy",
    informative: "clearest and most valuable information — key insights and takeaways",
    emotional:   "most emotionally resonant moments — story, vulnerability, or inspiration",
    funny:       "funniest and most entertaining moments — humor and personality",
  };

  const prompt = `You are an expert video editor. Analyze this transcript and select the BEST segments to create a ${targetDuration}-second highlight reel optimized for: ${goalDescriptions[goal] ?? goal}.

TRANSCRIPT SEGMENTS:
${segments.map((s) => `[${s.startTime.toFixed(1)}s - ${s.endTime.toFixed(1)}s] "${s.text}"`).join("\n")}

Total video duration: ${totalDuration.toFixed(1)}s
Target highlight duration: ~${targetDuration}s

Rules:
1. Select segments whose combined duration is close to ${targetDuration}s (within ±10s)
2. Prefer segments from the beginning (strong hook) and end (strong close)
3. Ensure selected segments flow naturally together
4. Pick the most engaging, clear, and relevant moments

Respond ONLY with a JSON object (no markdown, no explanation):
{
  "selectedSegments": [
    { "id": "seg_id", "startTime": 0.0, "endTime": 5.0, "reason": "strong hook" }
  ],
  "title": "Suggested title for this highlight",
  "description": "One sentence describing what this highlight captures",
  "estimatedDuration": 30.0
}`;

  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    messages: [{ role: "user", content: prompt }],
  });

  const text = message.content[0].type === "text" ? message.content[0].text : "";

  // Strip any markdown fences if Claude wraps it
  const cleaned = text.replace(/^```(?:json)?\n?/i, "").replace(/\n?```$/i, "").trim();

  let result;
  try {
    result = JSON.parse(cleaned);
  } catch {
    return NextResponse.json({ error: "Failed to parse AI response.", raw: text }, { status: 500 });
  }

  return NextResponse.json(result);
}
