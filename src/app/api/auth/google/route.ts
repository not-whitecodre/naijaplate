import { NextResponse } from "next/server";
import { authClient, safeNext } from "@/lib/auth";
import { fail, handle } from "@/lib/http";

/** Start Google sign-in. Supabase handles the Google side and returns to /auth/callback. */
export const GET = handle(async (req: Request) => {
  const url = new URL(req.url);
  const next = safeNext(url.searchParams.get("next"));
  if (!process.env.SUPABASE_PUBLISHABLE_KEY) return NextResponse.redirect(new URL("/signin?error=google", url.origin));
  const sb = await authClient();
  const { data, error } = await sb.auth.signInWithOAuth({
    provider: "google",
    // select_account: always show Google's account chooser, so a second person (or a second account) can sign in on a shared browser.
    options: { redirectTo: `${url.origin}/auth/callback?next=${encodeURIComponent(next)}`, queryParams: { prompt: "select_account" } },
  });
  if (error || !data.url) return fail(502, "Google sign-in is not available right now.");
  return NextResponse.redirect(data.url);
});
