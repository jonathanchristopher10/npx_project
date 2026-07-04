import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const SELFIE_BUCKET = "selfies";
export const RESULT_BUCKET = "results";

let admin: SupabaseClient | null = null;

/** Whether Supabase persistence is configured. When false, we still generate
 *  images but skip storage, the DB row, and the rate limit. */
export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/** Server-only Supabase client using the service role key. Never import client-side. */
export function getSupabaseAdmin(): SupabaseClient {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not set");
  }
  if (!admin) admin = createClient(url, key, { auth: { persistSession: false } });
  return admin;
}

/** Upload a buffer and return its public URL. */
export async function uploadImage(
  bucket: string,
  path: string,
  data: Buffer,
  contentType: string,
): Promise<string> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, data, { contentType, upsert: false });
  if (error) throw error;
  const { data: pub } = supabase.storage.from(bucket).getPublicUrl(path);
  return pub.publicUrl;
}
