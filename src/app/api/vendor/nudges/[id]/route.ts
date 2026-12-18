import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, handle } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import { BUSY, tooManyRecentCalls } from "@/lib/throttle";
import { answerNudge } from "@/lib/data/nudges";
import { replanAfterSoldOut } from "@/lib/agents/replan-after";

// Replans run after the vendor already has their answer.
export const maxDuration = 300;

const Body = z.object({ answer: z.string().min(1).max(80) });

/** The vendor taps an answer. A "sold out" re-plans only the affected meals of eaters who had it today. */
export const POST = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await getSessionUser();
  if (!user) return fail(401, "Sign in first.");
  if (user.role !== "vendor" || !user.vendorId) return fail(403, "This is for vendors.");
  if (tooManyRecentCalls(`sold:${user.userId}`, 30, 10)) return fail(429, BUSY); // each switch can re-plan several eaters
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, "Send { answer }.");
  const { id } = await ctx.params;
  const result = await answerNudge(user.vendorId, id, parsed.data.answer);
  if ("error" in result) return fail(result.status, result.error);
  return NextResponse.json({ ok: true, eatersReplanned: await replanAfterSoldOut(user.vendorId, result) });
});
