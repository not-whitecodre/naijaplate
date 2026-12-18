import "server-only";
import { fail } from "./http";
import { getSessionUser } from "./session";
import { vendorForOwner } from "./data/intake";
import type { SessionUser } from "./contract";

/** Intake is for real vendors (not sample accounts). Returns the user or an error response. */
export async function intakeUser(opts: { needVendor?: boolean } = {}) {
  const user = await getSessionUser();
  if (!user) return { error: fail(401, "Sign in first.") };
  if (user.role !== "vendor") return { error: fail(403, "This is for vendors.") };
  if (user.isSample) return { error: fail(403, "Sample vendors already have a menu.") };
  const vendor = await vendorForOwner(user.userId);
  if (opts.needVendor && !vendor) return { error: fail(409, "Start with your business name.") };
  return { user: user as SessionUser, vendor };
}
