import "server-only";
import { fail } from "./http";
import { getSessionUser } from "./session";
import { vendorForOwner } from "./data/intake";

/** The signed-in vendor's own shop. Writes are refused for sample accounts so the sample network stays as it is. */
export async function shopOwner(opts: { write: boolean; needMenu?: boolean }) {
  const user = await getSessionUser();
  if (!user) return { error: fail(401, "Sign in first.") };
  if (user.role !== "vendor") return { error: fail(403, "This is for vendors.") };
  if (opts.write && user.isSample) return { error: fail(403, "Sample accounts can't be changed.") };
  const vendor = await vendorForOwner(user.userId);
  if (!vendor) return { error: fail(409, "Set up your shop first.") };
  if (opts.needMenu && !vendor.intake_complete) return { error: fail(409, "Finish setting up your menu first.") };
  return { user, vendor };
}
