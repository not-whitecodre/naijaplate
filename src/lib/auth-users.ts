import "server-only";
import { cookies } from "next/headers";
import type { User } from "@supabase/supabase-js";
import { db, must } from "./db";
import { SESSION_COOKIE, sessionUserById } from "./session";

/** After any real sign-in (Google or email): make sure there is a NaijaPlate user, and drop a sample session. */
export async function finishSignIn(au: User) {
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
  return sessionUserById(rows[0].user_id);
}
