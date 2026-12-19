import { NextResponse } from "next/server";
import { authClient, safeNext } from "@/lib/auth";
import { handle } from "@/lib/http";
import { finishSignIn } from "@/lib/auth-users";

/** A tiny page that sends the person (and the one-time code) back into the Android app. */
function handBackToApp(code: string | null, next: string) {
  const ok = code && /^[A-Za-z0-9._-]{8,300}$/.test(code);
  const link = ok ? `naijaplate://auth?code=${encodeURIComponent(code)}&next=${encodeURIComponent(next)}` : "naijaplate://auth?error=google";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Back to NaijaPlate</title>
<style>body{font-family:system-ui,sans-serif;background:#f5f7fb;color:#0f1a33;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:24px}
a{display:inline-block;margin-top:16px;background:#1f4fd8;color:#fff;text-decoration:none;padding:14px 28px;border-radius:14px;font-weight:600}</style></head>
<body><div><p style="font-size:18px;font-weight:600">${ok ? "Signed in with Google." : "Google sign-in didn't finish."}</p><p>Going back to the NaijaPlate app…</p><a href="${link}">Open NaijaPlate</a></div>
<script>setTimeout(function(){location.href=${JSON.stringify(link)}},150)</script></body></html>`;
  return new NextResponse(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

// Google sends people back here (through Supabase). We finish the sign-in, make
// sure there is a NaijaPlate user for this person, and send them on.
export const GET = handle(async (req: Request) => {
  const url = new URL(req.url);
  const next = safeNext(url.searchParams.get("next"));
  const code = url.searchParams.get("code");
  if (url.searchParams.get("app") === "1") return handBackToApp(code, next); // Google ran in the phone's browser; the app finishes the sign-in
  const back = (path: string) => NextResponse.redirect(new URL(path, url.origin));
  if (!code) return back("/signin?error=google");

  const sb = await authClient();
  const { data, error } = await sb.auth.exchangeCodeForSession(code);
  if (error || !data.user) return back("/signin?error=google");
  const au = data.user;

  const user = await finishSignIn(au);
  // Sign-up passes the chosen role along as /welcome?as=eater|vendor.
  if (!user || user.role === null) return back(next.startsWith("/welcome") ? next : "/welcome");
  if (user.needsOnboarding) return back(user.role === "vendor" ? "/vendor/intake" : "/onboarding/eater");
  return back(next);
});
