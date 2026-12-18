import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

// Supabase Auth client for the signed-in person (Google sign-in). Uses the
// publishable key and the request's cookies. Database reads still go through
// db() with the secret key, after we know who is asking.
export async function authClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Sign-in is not configured (SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY missing).");
  const store = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Called from a server component render, where cookies are read-only. Route handlers can write.
        }
      },
    },
  });
}

/** The Supabase Auth user id of the signed-in person, or null. Never throws. */
export async function authUserId(): Promise<string | null> {
  if (!process.env.SUPABASE_PUBLISHABLE_KEY) return null;
  try {
    const sb = await authClient();
    const { data } = await sb.auth.getUser();
    return data.user?.id ?? null;
  } catch {
    return null;
  }
}

/** Only allow redirects to our own paths. */
export function safeNext(next: string | null | undefined, fallback = "/plan"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
