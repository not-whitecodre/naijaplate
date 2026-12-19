import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, handle } from "@/lib/http";
import { intakeUser } from "@/lib/intake-guard";
import { catalogue } from "@/lib/data/intake";
import { BUSY, tooManyRecentCalls } from "@/lib/throttle";
import { attachListing, DishDraftSchema, type DishDraft } from "@/lib/menu-schema";
import { readMenu } from "@/lib/agents/intake";
import { getModelClient, ModelOfflineError, ModelShapeError } from "@/lib/model";
import type { IntakeReadBack } from "@/lib/contract";

export const maxDuration = 90;
const Body = z
  .object({
    text: z.string().trim().min(3, "Type at least one dish and its price.").max(2000).optional(),
    dishes: z.array(DishDraftSchema).min(1, "Add at least one dish.").max(20).optional(),
  })
  .refine((b) => b.text || b.dishes, { message: "Type at least one dish and its price." });

/** One line the agent can read for a dish card: name, price, portion and what is in it. */
function lineFor(d: DishDraft): string {
  const bits = [`${d.name} ${d.priceNgn}`];
  if (d.portion) bits.push(`portion: ${d.portion}`);
  if (d.ingredients?.length) bits.push(`made with: ${d.ingredients.join(", ")}`);
  else if (d.description) bits.push(`about: ${d.description}`);
  return bits.join(" | ");
}

/** The agent reads the menu back. Nothing is saved until the vendor confirms. */
export const POST = handle(async (req: Request) => {
  const r = await intakeUser({ needVendor: true });
  if (r.error) return r.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Type your menu.");
  if (tooManyRecentCalls(`menu:${r.user.userId}`, 30, 10)) return fail(429, BUSY);
  try {
    const drafts = p.data.dishes;
    const text = drafts ? drafts.map(lineFor).join("\n") : (p.data.text as string);
    const rb = await readMenu(getModelClient(), text, await catalogue());
    const out: IntakeReadBack = { status: "ok", sayBack: rb.sayBack, items: drafts ? attachListing(rb.items, drafts) : rb.items, questions: rb.questions, unclear: rb.unclear };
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
