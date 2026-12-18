import "server-only";
import { cookies } from "next/headers";
import { db, must } from "./db";
import type { SessionUser } from "./contract";

// Version one: a demo account switcher. The cookie holds a demo user id.
// Only demo users can be chosen (checked in POST /api/session).
export const SESSION_COOKIE = "np_user";

export async function getSessionUser(): Promise<SessionUser | null> {
  const userId = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!userId) return null;
  const rows = must(
    await db().from("users").select("user_id, role, display_name, vendors(vendor_id)").eq("user_id", userId).limit(1),
  ) as { user_id: string; role: SessionUser["role"]; display_name: string; vendors: { vendor_id: string }[] }[];
  const u = rows[0];
  if (!u) return null;
  return { userId: u.user_id, role: u.role, displayName: u.display_name, vendorId: u.vendors?.[0]?.vendor_id };
}
