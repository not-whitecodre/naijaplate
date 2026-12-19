import "server-only";
import { fail } from "./http";
import { getSessionUser } from "./session";
import { supplierRowForOwner } from "./data/suppliers";

/** The signed-in supplier's own business. Writes are refused for sample accounts so the sample network stays as it is. */
export async function supplierOwner(opts: { write: boolean; allowMissing?: boolean; needReady?: boolean }) {
  const user = await getSessionUser();
  if (!user) return { error: fail(401, "Sign in first.") };
  if (user.role !== "supplier") return { error: fail(403, "This is for suppliers.") };
  if (opts.write && user.isSample) return { error: fail(403, "Sample accounts can't be changed.") };
  const supplier = await supplierRowForOwner(user.userId);
  if (!supplier && !opts.allowMissing) return { error: fail(409, "Set up your business first.") };
  if (opts.needReady && !supplier?.intake_complete) return { error: fail(409, "Finish setting up your business first.") };
  return { user, supplier };
}

/** A finished vendor, for the vendor side of suppliers. */
export async function readyVendor(opts: { write: boolean }) {
  const user = await getSessionUser();
  if (!user) return { error: fail(401, "Sign in first.") };
  if (user.role !== "vendor" || !user.vendorId) return { error: fail(403, "This is for vendors.") };
  if (user.needsOnboarding) return { error: fail(409, "Finish setting up your shop first.") };
  if (opts.write && user.isSample) return { error: fail(403, "Sample accounts can't send enquiries.") };
  return { user, vendorId: user.vendorId };
}
