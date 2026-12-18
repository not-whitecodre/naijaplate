import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, handle } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import { BUSY, tooManyRecentCalls } from "@/lib/throttle";
import { setAvailability } from "@/lib/data/nudges";
import { replanAfterSoldOut } from "@/lib/agents/replan-after";

export const maxDuration = 300;
const Body = z.object({ menuItemId: z.string().min(1).max(40), available: z.boolean() });

/** The vendor marks a dish sold out (or back) for today. Sold out re-plans affected eaters in the background. */
export const POST = handle(async (req: Request) => {
  const user = await getSessionUser();
  if (!user) return fail(401, "Sign in first.");
  if (user.role !== "vendor" || !user.vendorId) return fail(403, "This is for vendors.");
  if (tooManyRecentCalls(`sold:${user.userId}`, 30, 10)) return fail(429, BUSY); // each switch can re-plan several eaters
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, "Send { menuItemId, available }.");
  const result = await setAvailability(user.vendorId, p.data.menuItemId, p.data.available);
  if ("error" in result) return fail(result.status, result.error);
  return NextResponse.json({ ok: true, eatersReplanned: await replanAfterSoldOut(user.vendorId, result) });
});
