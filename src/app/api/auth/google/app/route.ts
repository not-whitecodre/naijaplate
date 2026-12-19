import { NextResponse } from "next/server";
import { authClient, safeNext } from "@/lib/auth";
import { fail, handle } from "@/lib/http";
import { tooManyRecentCalls } from "@/lib/throttle";

/**
 * Google sign-in for the Android app. Google refuses to run inside an app's embedded web view, so the app opens
 * Google in the phone's browser and comes back through a link. This call is made from inside the app's web view: it
 * stores the PKCE secret there (as a cookie) and returns the Google address to open in the browser. The code that
 * Google sends back is useless without that secret, so another app that catches the return link gains nothing.
 */
export const POST = handle(async (req: Request) => {
  const url = new URL(req.url);
  if (!process.env.SUPABASE_PUBLISHABLE_KEY) return fail(502, "Google sign-in is not available right now.");
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (tooManyRecentCalls(`google-app:${ip}`, 20, 10)) return fail(429, "Too many tries. Please wait a few minutes.");
  const next = safeNext(url.searchParams.get("next"));
  const sb = await authClient();
  const { data, error } = await sb.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${url.origin}/auth/callback?next=${encodeURIComponent(next)}&app=1`,
      queryParams: { prompt: "select_account" },
      skipBrowserRedirect: true,
    },
  });
  if (error || !data.url) return fail(502, "Google sign-in is not available right now.");
  return NextResponse.json({ url: data.url });
});
