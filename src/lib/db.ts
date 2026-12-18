import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Server-only database client. Uses the secret key, which bypasses row level
// security, so every route must check who is asking before reading or writing.
let client: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Database is not configured (SUPABASE_URL or SUPABASE_SECRET_KEY missing).");
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

/** Throw on a Supabase error, return the data otherwise. */
export function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}
