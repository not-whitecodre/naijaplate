import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, handle } from "@/lib/http";
import { intakeUser } from "@/lib/intake-guard";
import { saveMenu, stateOf, vendorForOwner } from "@/lib/data/intake";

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
  items: z.array(Item).min(1, "Your menu needs at least one dish.").max(40),
  answers: z.array(z.object({ itemIndex: z.number().int().min(0), tag: AVOID, yes: z.boolean() })).max(200),
});

/** The vendor tapped "Yes, save my menu". */
export const POST = handle(async (req: Request) => {
  const r = await intakeUser({ needVendor: true });
  if (r.error) return r.error;
  const v = r.vendor!;
  if (v.intake_complete) return fail(409, "Your menu is already saved.");
  if (!v.area_id) return fail(409, "Tell us where your shop is first.");
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Check your menu and try again.");
  await saveMenu(v.vendor_id, p.data);
  return NextResponse.json(stateOf(await vendorForOwner(r.user.userId)));
});
