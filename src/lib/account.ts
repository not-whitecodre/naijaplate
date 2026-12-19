import "server-only";
import { authClient } from "./auth";
import { db, must } from "./db";
import type { AccountView } from "./contract";
import { getSessionUser } from "./session";
import { imageUrl } from "./storage";

/** The account screen's data for whoever is signed in (real or sample), or null when nobody is. */
export async function accountFor(): Promise<{ view: AccountView; userId: string; real: boolean } | null> {
  const user = await getSessionUser();
  if (!user) return null;
  const row = (must(await db().from("users").select("email, display_name, auth_user_id, avatar_path").eq("user_id", user.userId).limit(1)) as {
    email: string | null; display_name: string; auth_user_id: string | null; avatar_path: string | null;
  }[])[0];
  if (!row) return null;
  if (user.isSample || !row.auth_user_id) {
    return { userId: user.userId, real: false, view: { displayName: row.display_name, email: null, signInMethod: "sample", role: user.role, canChangeEmail: false, canEdit: false, avatarUrl: imageUrl(row.avatar_path) } };
  }
  // Ask Supabase Auth how this person signed in and what their email is now.
  const { data } = await (await authClient()).auth.getUser();
  const google = (data.user?.identities ?? []).some((i) => i.provider === "google") || data.user?.app_metadata?.provider === "google";
  return {
    userId: user.userId,
    real: true,
    view: {
      displayName: row.display_name,
      email: data.user?.email ?? row.email,
      signInMethod: google ? "google" : "email",
      role: user.role,
      canChangeEmail: !google,
      canEdit: true,
      avatarUrl: imageUrl(row.avatar_path),
    },
  };
}
