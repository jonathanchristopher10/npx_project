import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getTheme, type Gender } from "@/lib/themes";
import { buildPrompt } from "@/lib/prompts";
import { generatePersona } from "@/lib/gemini";
import {
  getSupabaseAdmin,
  isSupabaseConfigured,
  uploadImage,
  SELFIE_BUCKET,
  RESULT_BUCKET,
} from "@/lib/supabase";
import {
  getClientIp,
  hashIp,
  consumeRateLimit,
  countRecentGenerations,
  DAILY_LIMIT,
} from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 60;

const DATA_URL_RE = /^data:(image\/[a-zA-Z+]+);base64,(.+)$/;

function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } | null {
  const m = dataUrl.match(DATA_URL_RE);
  if (!m) return null;
  return { mimeType: m[1], base64: m[2] };
}

export async function POST(req: Request) {
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "Server missing GEMINI_API_KEY. Add it to .env.local and restart." },
      { status: 500 },
    );
  }

  let body: { themeId?: string; gender?: string; selfie?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { themeId, gender, selfie } = body;
  const theme = themeId ? getTheme(themeId) : undefined;

  if (!theme || (gender !== "male" && gender !== "female") || !selfie) {
    return NextResponse.json({ error: "Missing or invalid fields." }, { status: 400 });
  }

  const parsed = parseDataUrl(selfie);
  if (!parsed) {
    return NextResponse.json({ error: "Invalid image data." }, { status: 400 });
  }

  const persist = isSupabaseConfigured();
  const supabase = persist ? getSupabaseAdmin() : null;
  const ipHash = hashIp(getClientIp(req.headers));

  // Daily cap — two layers, both must pass:
  //  (a) in-memory guard: fast, per-instance, works even without Supabase.
  //  (b) durable DB count: authoritative across restarts / serverless instances.
  if (!consumeRateLimit(ipHash).ok) {
    return NextResponse.json(
      { error: "You've reached today's free limit. Come back tomorrow!" },
      { status: 429 },
    );
  }
  if (supabase && (await countRecentGenerations(supabase, ipHash)) >= DAILY_LIMIT) {
    return NextResponse.json(
      { error: "You've reached today's free limit. Come back tomorrow!" },
      { status: 429 },
    );
  }

  const id = randomUUID();
  const selfieBuffer = Buffer.from(parsed.base64, "base64");
  const selfieExt = parsed.mimeType.split("/")[1] ?? "jpeg";
  const selfiePath = `${theme.id}/${id}.${selfieExt}`;

  try {
    // 1. Reserve the slot durably BEFORE the paid model call, and store the
    //    selfie. The reservation row makes concurrent/other-instance requests
    //    count this attempt, so the cap can't be breached under load.
    if (supabase) {
      await supabase.from("generations").insert({
        id,
        theme_id: theme.id,
        gender,
        selfie_path: selfiePath,
        status: "pending",
        ip_hash: ipHash,
      });
      await uploadImage(SELFIE_BUCKET, selfiePath, selfieBuffer, parsed.mimeType);
    }

    // 2. Generate with Gemini
    const prompt = buildPrompt(theme, gender as Gender);
    const result = await generatePersona(parsed.base64, parsed.mimeType, prompt);

    // 3. Store the result — or return it inline when persistence is off
    if (!supabase) {
      const dataUrl = `data:${result.mimeType};base64,${result.base64}`;
      return NextResponse.json({ imageUrl: dataUrl });
    }

    const resultBuffer = Buffer.from(result.base64, "base64");
    const resultExt = result.mimeType.split("/")[1] ?? "png";
    const resultPath = `${theme.id}/${id}.${resultExt}`;
    const resultUrl = await uploadImage(
      RESULT_BUCKET,
      resultPath,
      resultBuffer,
      result.mimeType,
    );

    // 4. Mark the reservation complete
    await supabase
      .from("generations")
      .update({ result_path: resultPath, status: "completed" })
      .eq("id", id);

    return NextResponse.json({ imageUrl: resultUrl });
  } catch (err) {
    const code = err instanceof Error ? err.message : "";
    // Mark the reserved row as failed (kept, so it still counts toward the cap).
    if (supabase) {
      await supabase
        .from("generations")
        .update({ status: "error", error: code.slice(0, 200) })
        .eq("id", id)
        .then(undefined, () => {});
    }

    if (code === "NO_IMAGE") {
      return NextResponse.json(
        {
          error:
            "We couldn't generate a portrait from that photo. Try a clearer, well-lit selfie.",
        },
        { status: 422 },
      );
    }

    if (code === "QUOTA") {
      return NextResponse.json(
        {
          error:
            "The image service is over its quota. Enable billing on your Gemini project, then try again.",
        },
        { status: 429 },
      );
    }

    if (code === "AUTH") {
      return NextResponse.json(
        { error: "The Gemini API key is invalid or lacks image-generation access." },
        { status: 401 },
      );
    }

    console.error("generate failed:", err);
    return NextResponse.json(
      { error: "Generation failed. Please try again in a moment." },
      { status: 500 },
    );
  }
}
