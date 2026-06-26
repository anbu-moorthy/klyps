import { NextRequest, NextResponse } from "next/server";
import Replicate from "replicate";

export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const apiKey = process.env.REPLICATE_API_TOKEN;
  if (!apiKey) {
    return NextResponse.json(
      { error: "REPLICATE_API_TOKEN is not configured. Add it to .env.local." },
      { status: 503 }
    );
  }

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  if (!file) {
    return NextResponse.json({ error: "No image provided." }, { status: 400 });
  }

  // Convert to base64 data URL for Replicate
  const arrayBuffer = await file.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  const dataUrl = `data:${file.type};base64,${base64}`;

  const replicate = new Replicate({ auth: apiKey });

  // Use lucataco/remove-bg — fast, high quality background removal
  const output = await replicate.run(
    "lucataco/remove-bg:95fcc2a26d3899cd6c2691c900465aaeff466285a65c14638cc5f36f34befaf1",
    { input: { image: dataUrl } }
  );

  // Replicate returns a URL or ReadableStream — convert to base64 for the client
  if (output && typeof output === "object" && "url" in (output as object)) {
    const url = (output as { url: () => string }).url();
    const imgRes = await fetch(url);
    const imgBuf = await imgRes.arrayBuffer();
    const imgBase64 = Buffer.from(imgBuf).toString("base64");
    return NextResponse.json({ image: `data:image/png;base64,${imgBase64}` });
  }

  if (typeof output === "string") {
    const imgRes = await fetch(output);
    const imgBuf = await imgRes.arrayBuffer();
    const imgBase64 = Buffer.from(imgBuf).toString("base64");
    return NextResponse.json({ image: `data:image/png;base64,${imgBase64}` });
  }

  return NextResponse.json({ error: "Unexpected response from Replicate." }, { status: 500 });
}
