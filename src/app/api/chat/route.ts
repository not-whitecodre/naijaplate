import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, handle } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import { ask, todaysChat } from "@/lib/agents/chat-service";
import { BUSY, modelBudgetSpent, tooManyRecentRuns } from "@/lib/throttle";

export const maxDuration = 120;
const Body = z.object({ text: z.string().trim().min(2, "Type a question.").max(300, "Keep it under 300 characters.") });

async function eater() {
  const user = await getSessionUser();
  if (!user) return { error: fail(401, "Sign in first.") };
  if (user.role !== "eater") return { error: fail(403, "This is for eaters.") };
  return { user };
}

export const GET = handle(async () => {
  const r = await eater();
  if (r.error) return r.error;
  return NextResponse.json({ messages: await todaysChat(r.user.userId) });
});

export const POST = handle(async (req: Request) => {
  const r = await eater();
  if (r.error) return r.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Type a question.");
  if (await tooManyRecentRuns(r.user.userId, 40, 10)) return fail(429, BUSY);
  if (await modelBudgetSpent()) return fail(429, BUSY);
  return NextResponse.json(await ask(r.user.userId, p.data.text));
});
