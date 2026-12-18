import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, handle } from "@/lib/http";
import { intakeUser } from "@/lib/intake-guard";
import { catalogue } from "@/lib/data/intake";
import { BUSY, tooManyRecentCalls } from "@/lib/throttle";
import { readMenu } from "@/lib/agents/intake";
import { getModelClient, ModelOfflineError, ModelShapeError } from "@/lib/model";
import type { IntakeReadBack } from "@/lib/contract";

export const maxDuration = 90;
const Body = z.object({ text: z.string().trim().min(3, "Type at least one dish and its price.").max(2000) });

/** The agent reads the menu back. Nothing is saved until the vendor confirms. */
export const POST = handle(async (req: Request) => {
  const r = await intakeUser({ needVendor: true });
  if (r.error) return r.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Type your menu.");
  if (tooManyRecentCalls(`menu:${r.user.userId}`, 12, 10)) return fail(429, BUSY);
  try {
    const rb = await readMenu(getModelClient(), p.data.text, await catalogue());
    const out: IntakeReadBack = { status: "ok", sayBack: rb.sayBack, items: rb.items, questions: rb.questions, unclear: rb.unclear };
    return NextResponse.json(out);
  } catch (e) {
    if (e instanceof ModelOfflineError || e instanceof ModelShapeError) {
      console.error("[intake]", (e as Error).message);
      const out: IntakeReadBack = { status: "offline", sayBack: "", items: [], questions: [], unclear: [] };
      return NextResponse.json(out);
    }
    throw e;
  }
});
