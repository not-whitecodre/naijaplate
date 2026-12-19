import "server-only";
import { cookies } from "next/headers";
import { db, must } from "./db";
import type { SessionUser } from "./contract";
import { authUserId } from "./auth";
import { imageUrl } from "./storage";

// Two ways in:
// 1. Real accounts: Google sign-in through Supabase Auth, linked by users.auth_user_id.
// 2. "Try a sample account": a cookie holding a sample (is_demo) user id, chosen in POST /api/session.
// A real sign-in wins over a sample cookie.
export const SESSION_COOKIE = "np_user";

export async function getSessionUser(): Promise<SessionUser | null> {
  const authId = await authUserId();
  if (authId) {
    const rows = must(await db().from("users").select("user_id").eq("auth_user_id", authId).limit(1)) as { user_id: string }[];
    if (rows[0]) return sessionUserById(rows[0].user_id);
  }
  const userId = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!userId) return null;
  const u = await sessionUserById(userId);
  return u?.isSample ? u : null; // the cookie can only ever stand for a sample account
}

export async function sessionUserById(userId: string): Promise<SessionUser | null> {
  const rows = must(
    await db()
      .from("users")
      .select("user_id, role, display_name, avatar_path, is_demo, vendors(vendor_id, intake_complete, business_name), suppliers(supplier_id, intake_complete, business_name), eater_profiles(user_id)")
      .eq("user_id", userId)
      .limit(1),
  ) as unknown as {
    user_id: string;
    role: SessionUser["role"];
    display_name: string;
    avatar_path: string | null;
    is_demo: boolean;
    vendors: { vendor_id: string; intake_complete: boolean; business_name: string | null }[];
    suppliers: { supplier_id: string; intake_complete: boolean; business_name: string | null } | { supplier_id: string; intake_complete: boolean; business_name: string | null }[] | null; // unique owner: an object
    eater_profiles: { user_id: string } | { user_id: string }[] | null; // one-to-one joins come back as an object
  }[];
  const u = rows[0];
  if (!u) return null;
  const vendor = u.vendors?.[0];
  const supplier = Array.isArray(u.suppliers) ? u.suppliers[0] : u.suppliers ?? undefined;
  const hasEaterProfile = Array.isArray(u.eater_profiles) ? u.eater_profiles.length > 0 : Boolean(u.eater_profiles);
  const needsOnboarding =
    u.role === null || (u.role === "eater" && !hasEaterProfile) || (u.role === "vendor" && !vendor?.intake_complete) || (u.role === "supplier" && !supplier?.intake_complete);
  return {
    userId: u.user_id,
    role: u.role,
    displayName: u.display_name,
    vendorId: vendor?.vendor_id,
    avatarUrl: imageUrl(u.avatar_path),
    supplierId: supplier?.supplier_id,
    supplierName: supplier?.business_name ?? undefined,
    vendorName: vendor?.business_name ?? undefined,
    isSample: u.is_demo,
    needsOnboarding,
  };
}
