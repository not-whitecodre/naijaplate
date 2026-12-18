import { NextResponse } from "next/server";
import { fail, handle } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import { todayPlan } from "@/lib/agents/meal-service";
import { BUSY, modelBudgetSpent, tooManyRecentRuns } from "@/lib/throttle";

// Agent runs can take a while on venue Wi-Fi.
export const maxDuration = 120;

async function forEater() {
  const user = await getSessionUser();
  if (!user) return { error: fail(401, "Choose an account first.") };
  if (user.role !== "eater") return { error: fail(403, "Plans are for eaters.") };
  return { user };
}

/** Today's plan. If there is none yet, the meal agent makes one. */
export const GET = handle(async () => {
  const r = await forEater();
  if (r.error) return r.error;
  return NextResponse.json(await todayPlan(r.user.userId));
});

/** "Plan again": the agent makes a fresh plan for today. */
export const POST = handle(async () => {
  const r = await forEater();
  if (r.error) return r.error;
  if (await tooManyRecentRuns(r.user.userId, 12, 10)) return fail(429, BUSY);
  if (await modelBudgetSpent()) return fail(429, BUSY);
  return NextResponse.json(await todayPlan(r.user.userId, { force: true }));
});
