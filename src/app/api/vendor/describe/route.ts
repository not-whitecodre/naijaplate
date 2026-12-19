import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, handle } from "@/lib/http";
import { vendorForAi } from "@/lib/vendor-ai-guard";
import { BUSY, tooManyRecentCalls } from "@/lib/throttle";
import { describeDish } from "@/lib/agents/vendor-helpers";
import { getModelClient, ModelOfflineError, ModelShapeError } from "@/lib/model";
import type { DescribeResult } from "@/lib/contract";

const Body = z.object({
  target: z.literal("dish"),
  name: z.string().trim().min(2, "Give the dish a name first.").max(80),
  ingredients: z.array(z.string().trim().min(1).max(40)).max(15).optional(),
  portion: z.string().trim().max(40).nullish(),
});

/** A short suggested description for one dish. Nothing is saved: the vendor reads it, edits it, and saves the dish as usual. */
export const POST = handle(async (req: Request) => {
  const r = await vendorForAi({ budget: true });
  if (r.error) return r.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Give the dish a name first.");
  if (tooManyRecentCalls(`describe:${r.user.userId}`, 30, 10)) return fail(429, BUSY);
  try {
    const description = await describeDish(getModelClient(), p.data);
    const out: DescribeResult = description ? { status: "ok", description } : { status: "offline" };
    return NextResponse.json(out);
  } catch (e) {
    if (e instanceof ModelOfflineError || e instanceof ModelShapeError) {
      console.error("[describe]", (e as Error).message);
      const out: DescribeResult = { status: "offline" };
      return NextResponse.json(out);
    }
    throw e;
  }
});
