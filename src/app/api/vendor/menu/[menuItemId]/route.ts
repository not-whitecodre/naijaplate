import { after, NextResponse } from "next/server";
import { z } from "zod";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";
import { shopOwner } from "@/lib/shop-guard";
import { itemsInTodaysPlans } from "@/lib/data/nudges";
import { currentPlanDraft } from "@/lib/data/plans";
import { replanSlots } from "@/lib/agents/meal-service";
import type { MealSlot } from "@/lib/contract";

export const maxDuration = 300;

const Patch = z
  .object({
    priceNgn: z.number().int().min(50, "Price must be at least ₦50.").max(1_000_000).optional(),
    name: z.string().trim().min(1, "Give the dish a name.").max(80).optional(),
    portion: z.string().trim().max(40).nullable().optional(),
    description: z.string().trim().max(300).nullable().optional(),
    ingredients: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
    mealSlots: z.array(z.enum(["breakfast", "lunch", "dinner", "snack"])).min(1, "Pick at least one meal time.").max(4).optional(),
  })
  .refine((b) => Object.keys(b).length > 0, { message: "Nothing to change." });

async function ownedItem(vendorId: string, menuItemId: string) {
  const rows = must(await db().from("menu_items").select("menu_item_id").eq("menu_item_id", menuItemId).eq("vendor_id", vendorId).limit(1)) as unknown[];
  return rows.length > 0;
}

type Ctx = { params: Promise<{ menuItemId: string }> };

/** Change a dish's name, price, portion, description, ingredients or meal times. A new price counts as confirmed today. */
export const PATCH = handle(async (req: Request, ctx: Ctx) => {
  const r = await shopOwner({ write: true, needMenu: true });
  if (r.error) return r.error;
  const { menuItemId } = await ctx.params;
  const p = Patch.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Check the change and try again.");
  if (!(await ownedItem(r.vendor.vendor_id, menuItemId))) return fail(404, "That dish is not on your menu.");
  const b = p.data;
  const update: Record<string, unknown> = {};
  if (b.name !== undefined) update.display_name = b.name;
  if (b.portion !== undefined) update.portion = b.portion || null;
  if (b.description !== undefined) update.description = b.description || null;
  if (b.ingredients !== undefined) update.ingredients = [...new Set(b.ingredients)];
  if (b.mealSlots !== undefined) update.meal_slots = [...new Set(b.mealSlots)];
  if (b.priceNgn !== undefined) {
    update.default_price_ngn = b.priceNgn;
    update.price_confirmed_at = new Date().toISOString();
  }
  must(await db().from("menu_items").update(update).eq("menu_item_id", menuItemId));
  // A price set today by an older answer would hide the new price; clear it.
  if (b.priceNgn !== undefined) must(await db().from("board_entries").update({ price_today_ngn: null }).eq("menu_item_id", menuItemId));
  return NextResponse.json({ ok: true });
});

/** Take a dish off the menu. Eaters whose plan today used it get only that meal re-planned; past plans keep their text. */
export const DELETE = handle(async (_req: Request, ctx: Ctx) => {
  const r = await shopOwner({ write: true, needMenu: true });
  if (r.error) return r.error;
  const { menuItemId } = await ctx.params;
  if (!(await ownedItem(r.vendor.vendor_id, menuItemId))) return fail(404, "That dish is not on your menu.");
  const name = (must(await db().from("menu_items").select("display_name").eq("menu_item_id", menuItemId).limit(1)) as { display_name: string }[])[0]?.display_name ?? "A dish";
  // Find the meals to re-plan before the dish is gone (the plans lose the link when it is deleted).
  const eaters = (await itemsInTodaysPlans(r.vendor.vendor_id)).get(menuItemId) ?? [];
  const jobs: { eater: string; slots: MealSlot[] }[] = [];
  for (const eater of eaters) {
    const draft = await currentPlanDraft(eater);
    const slots = (draft?.planned_meals ?? []).filter((m) => m.planned_items.some((i) => i.menu_item_id === menuItemId)).map((m) => m.slot as MealSlot);
    if (slots.length) jobs.push({ eater, slots });
  }
  must(await db().from("menu_items").delete().eq("menu_item_id", menuItemId));
  const change = `${name} is no longer sold by ${r.vendor.business_name}.`;
  after(async () => {
    for (const j of jobs) {
      try {
        await replanSlots(j.eater, j.slots, change, "vendor_change");
      } catch (e) {
        console.error("[replan]", j.eater, e);
      }
    }
  });
  return NextResponse.json({ ok: true, eatersReplanned: jobs.length });
});
