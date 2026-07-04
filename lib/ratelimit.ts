import { createHash } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Max generations allowed per IP per rolling 24h window. */
export const DAILY_LIMIT = Number(process.env.DAILY_LIMIT ?? 5);
const WINDOW_MS = 24 * 60 * 60 * 1000;

/** Hash the client IP so we never store a raw address. */
export function hashIp(ip: string): string {
  const salt = process.env.IP_HASH_SALT ?? "nfx-persona";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

/** Best-effort client IP from proxy headers. */
export function getClientIp(headers: Headers): string {
  const fwd = headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return headers.get("x-real-ip") ?? "0.0.0.0";
}

/**
 * In-memory rolling-window limiter. This is the authoritative cost guard so the
 * daily cap is enforced even without Supabase configured.
 *
 * NOTE: it is per-server-instance. For multi-instance production (e.g. Vercel
 * serverless), back this with a shared store (Supabase/Upstash). For local
 * testing and a single instance it cannot be breached.
 */
const hits = new Map<string, number[]>();

/**
 * Atomically check + reserve a slot. Returns ok:false when the caller is already
 * at the limit (no slot consumed). Consuming up front means concurrent requests
 * cannot race past the cap.
 */
export function consumeRateLimit(ipHash: string): { ok: boolean; remaining: number } {
  const now = Date.now();
  const recent = (hits.get(ipHash) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= DAILY_LIMIT) {
    hits.set(ipHash, recent);
    return { ok: false, remaining: 0 };
  }
  recent.push(now);
  hits.set(ipHash, recent);
  return { ok: true, remaining: DAILY_LIMIT - recent.length };
}

/**
 * Durable count of this IP's generations in the last 24h, from the database.
 * This is the authoritative guard in production (survives restarts and works
 * across serverless instances). Every attempt reserves a row, so this counts
 * both in-flight and finished generations. Fails open on DB errors — the
 * in-memory guard still applies.
 */
export async function countRecentGenerations(
  supabase: SupabaseClient,
  ipHash: string,
): Promise<number> {
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const { count, error } = await supabase
    .from("generations")
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .gte("created_at", since);
  if (error) {
    console.error("rate limit count failed", error);
    return 0;
  }
  return count ?? 0;
}
