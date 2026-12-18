import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { authClient, safeNext } from "@/lib/auth";
import { db, must } from "@/lib/db";
import { handle } from "@/lib/http";
import { SESSION_COOKIE, sessionUserById } from "@/lib/session";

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

  let rows = must(await db().from("users").select("user_id").eq("auth_user_id", au.id).limit(1)) as { user_id: string }[];
  if (!rows[0]) {
    const name = (au.user_metadata?.full_name as string | undefined) ?? (au.user_metadata?.name as string | undefined) ?? au.email?.split("@")[0] ?? "Friend";
    rows = must(
      await db()
        .from("users")
        .insert({ auth_user_id: au.id, email: au.email ?? null, display_name: name.slice(0, 80), role: null, is_demo: false })
        .select("user_id"),
    ) as { user_id: string }[];
  }
  (await cookies()).delete(SESSION_COOKIE); // a real sign-in replaces any sample account

  const user = await sessionUserById(rows[0].user_id);
  if (!user || user.role === null) return back("/welcome");
  if (user.needsOnboarding) return back(user.role === "vendor" ? "/vendor/intake" : "/onboarding/eater");
  return back(next);
});
