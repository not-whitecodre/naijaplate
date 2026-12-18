import { NextResponse } from "next/server";
import { authClient, safeNext } from "@/lib/auth";
import { handle } from "@/lib/http";
import { finishSignIn } from "@/lib/auth-users";

// Google sends people back here (through Supabase). We finish the sign-in, make
// sure there is a NaijaPlate user for this person, and send them on.
export const GET = handle(async (req: Request) => {
  const url = new URL(req.url);
  const next = safeNext(url.searchParams.get("next"));
  const code = url.searchParams.get("code");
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
