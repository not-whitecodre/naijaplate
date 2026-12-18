import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, handle } from "@/lib/http";
import { shopOwner } from "@/lib/shop-guard";
import { saveMenu } from "@/lib/data/intake";

const AVOID = z.enum(["fish", "egg", "meat", "milk", "groundnut"]);
const Item = z.object({
  displayName: z.string().trim().min(1).max(80),
  priceNgn: z.number().int().positive().max(1_000_000),
  portion: z.string().trim().max(40).nullable(),
  dishId: z.string().max(40).nullable(),
  kind: z.enum(["main", "side", "fruit", "snack", "drink"]),
  groups: z.array(z.enum(["staple", "animal_protein", "legume", "vegetable", "fruit"])).max(5),
  flags: z.array(z.enum(["fried", "oily", "sugary"])).max(3),
  avoidTags: z.array(AVOID).max(5),
  possibleAvoidTags: z.array(AVOID).max(5),
  mealSlots: z.array(z.enum(["breakfast", "lunch", "dinner", "snack"])).min(1).max(4),
});
const Body = z.object({
  items: z.array(Item).min(1, "Add at least one dish.").max(40),
  answers: z.array(z.object({ itemIndex: z.number().int().min(0), tag: AVOID, yes: z.boolean() })).max(200),
});

/** Add dishes after intake. Read them back first with POST /api/intake/menu. A dish with the same name is skipped. */
export const POST = handle(async (req: Request) => {
  const r = await shopOwner({ write: true, needMenu: true });
  if (r.error) return r.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Check the dishes and try again.");
  return NextResponse.json(await saveMenu(r.vendor.vendor_id, p.data, { complete: false }));
});
