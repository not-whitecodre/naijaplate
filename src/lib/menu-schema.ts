import { z } from "zod";
import type { IntakeItem } from "./contract";

const AVOID = z.enum(["fish", "egg", "meat", "milk", "groundnut"]);
const ingredient = z.string().trim().min(1).max(40);

export const IntakeItemSchema = z.object({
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
  description: z.string().trim().max(300).nullish(),
  ingredients: z.array(ingredient).max(20).optional(),
});

export const ConfirmSchema = (minMessage: string) =>
  z.object({
    items: z.array(IntakeItemSchema).min(1, minMessage).max(40),
    answers: z.array(z.object({ itemIndex: z.number().int().min(0), tag: AVOID, yes: z.boolean() })).max(200),
  });

/** What a vendor can type into one dish card, before the agent tags it. */
export const DishDraftSchema = z.object({
  name: z.string().trim().min(1, "Give each dish a name.").max(80),
  priceNgn: z.number().int().min(50, "Price must be at least ₦50.").max(1_000_000),
  portion: z.string().trim().max(40).nullish(),
  description: z.string().trim().max(300).nullish(),
  ingredients: z.array(ingredient).max(20).optional(),
});
export type DishDraft = z.infer<typeof DishDraftSchema>;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** The agent tidies names and tags dishes; the vendor's own description, ingredients and portion are kept as written. */
export function attachListing(items: IntakeItem[], drafts: DishDraft[]): IntakeItem[] {
  return items.map((it, i) => {
    const n = norm(it.displayName);
    const d =
      drafts.find((x) => norm(x.name) === n) ??
      drafts.find((x) => n.includes(norm(x.name)) || norm(x.name).includes(n)) ??
      (items.length === drafts.length ? drafts[i] : undefined);
    if (!d) return it;
    return { ...it, priceNgn: d.priceNgn, portion: d.portion?.trim() || it.portion, description: d.description?.trim() || null, ingredients: d.ingredients ?? [] };
  });
}

