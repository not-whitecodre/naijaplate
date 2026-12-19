import "server-only";
import { fail } from "./http";
import { getSessionUser } from "./session";
import { modelBudgetSpent, BUSY } from "./throttle";

/** Any signed-in vendor (sample vendors too: these helpers save nothing, so the sample loop can be tried). */
export async function vendorForAi(opts: { budget?: boolean } = {}) {
  const user = await getSessionUser();
  if (!user) return { error: fail(401, "Sign in first.") };
  if (user.role !== "vendor") return { error: fail(403, "This is for vendors.") };
  if (opts.budget && (await modelBudgetSpent())) return { error: fail(429, BUSY) };
  return { user };
}
