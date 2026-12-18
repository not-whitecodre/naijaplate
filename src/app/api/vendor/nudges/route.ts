import { NextResponse } from "next/server";
import { fail, handle } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import { todaysNudges } from "@/lib/data/nudges";

/** Today's one-tap questions for the signed-in vendor. */
export const GET = handle(async () => {
  const user = await getSessionUser();
  if (!user) return fail(401, "Sign in first.");
  if (user.role !== "vendor" || !user.vendorId) return fail(403, "This is for vendors.");
  return NextResponse.json(await todaysNudges(user.vendorId));
});
