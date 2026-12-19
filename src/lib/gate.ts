// The facts gate (check_facts). Plain code that checks hard facts only:
// ids exist, avoided foods, availability, opening hours, nearness, budget.
// It never judges balance: that is the meal agent's job.
// Pure function: the caller loads the context from the database.

import { AVOID_SHORT, tagsMentioned, wordsMentioned } from "./avoid";
import type { AvoidTag, MealSlot } from "./contract";
import type { EffectiveItem } from "./data/nearby";
import { STALE_CUSHION } from "./rules";

export interface DraftMeal {
  slot: MealSlot;
  source: "vendor" | "home";
  vendorId?: string;
  menuItemIds?: string[];
  recipeId?: string;
}

export interface GateContext {
  budgetNgn: number;
  mealSlots: MealSlot[];
  homeCookSlots: MealSlot[]; // empty when the eater never cooks
  avoidTags: AvoidTag[];
  avoidOther?: string[]; // the eater's own words, matched against dish names and ingredients
  nearVendors: Map<string, { open_days: string[]; open_from: string | null; open_to: string | null }>; // only vendors in near areas
  items: Map<string, EffectiveItem>;
  recipes: Map<string, { meal_slots: MealSlot[]; avoid_tags: AvoidTag[]; ingredients?: string; est_cost_per_portion_ngn: number }>;
  weekday: string; // "Mon".."Sun", Lagos
}

export interface GateResult {
  ok: boolean; // no fact problems (budget reported separately)
  problems: string[]; // plain sentences the agent can act on
  totalNgn: number; // exact total from database prices
  checkedTotalNgn: number; // total with the stale-price cushion, used for the budget check
  withinBudget: boolean;
  overBudgetByNgn: number;
}

// When each meal can be eaten, for "is the vendor open for that meal".
// Design choice (assumption): breakfast 06-11, lunch 11-16, dinner 16-22, snack any time open.
const SLOT_WINDOWS: Record<MealSlot, [string, string]> = {
  breakfast: ["06:00", "11:00"],
  lunch: ["11:00", "16:00"],
  dinner: ["16:00", "22:00"],
  snack: ["00:00", "24:00"],
};

export function openForSlot(
  v: { open_days: string[]; open_from: string | null; open_to: string | null },
  slot: MealSlot,
  weekday: string,
): boolean {
  if (!v.open_days.includes(weekday)) return false;
  if (!v.open_from || !v.open_to) return true;
  const [from, to] = SLOT_WINDOWS[slot];
  return v.open_from.slice(0, 5) < to && v.open_to.slice(0, 5) > from;
}

/** Why an item clashes with what the eater avoids: its tags, and the avoided foods named in its name or ingredients. Empty means it is fine. */
export function itemClashes(
  item: { name: string; avoidTags: AvoidTag[]; ingredients?: string[] },
  avoidTags: Iterable<AvoidTag>,
  avoidOther: string[] = [],
): string[] {
  const avoid = new Set(avoidTags);
  const reasons = new Set<string>();
  for (const t of item.avoidTags) if (avoid.has(t)) reasons.add(AVOID_SHORT[t].toLowerCase());
  const text = [item.name, ...(item.ingredients ?? [])].join(" ; ");
  for (const t of tagsMentioned(text, avoid)) if (!item.avoidTags.includes(t)) reasons.add(`${AVOID_SHORT[t].toLowerCase()} (named in the dish or its ingredients)`);
  for (const w of wordsMentioned(text, avoidOther)) reasons.add(`${w} (named in the dish or its ingredients)`);
  return [...reasons];
}

/** The same check for a home recipe: its tags and its ingredient text. */
export function recipeClashes(recipe: { avoid_tags: AvoidTag[]; ingredients?: string }, avoidTags: Iterable<AvoidTag>, avoidOther: string[] = []): string[] {
  const avoid = new Set(avoidTags);
  const reasons = new Set<string>();
  for (const t of recipe.avoid_tags) if (avoid.has(t)) reasons.add(AVOID_SHORT[t].toLowerCase());
  const text = recipe.ingredients ?? "";
  for (const t of tagsMentioned(text, avoid)) if (!recipe.avoid_tags.includes(t)) reasons.add(AVOID_SHORT[t].toLowerCase());
  for (const w of wordsMentioned(text, avoidOther)) reasons.add(w);
  return [...reasons];
}

export function checkFacts(meals: DraftMeal[], ctx: GateContext): GateResult {
  const problems: string[] = [];
  let total = 0;
  let checked = 0;
  const seenSlots = new Set<MealSlot>();
  const avoid = new Set(ctx.avoidTags);

  if (meals.length === 0) problems.push("The plan has no meals.");

  for (const meal of meals) {
    const where = `${meal.slot}`;
    if (!ctx.mealSlots.includes(meal.slot)) problems.push(`${where}: the eater does not plan ${meal.slot}.`);
    if (seenSlots.has(meal.slot)) problems.push(`${where}: this meal slot appears twice.`);
    seenSlots.add(meal.slot);

    if (meal.source === "vendor") {
      const vendor = meal.vendorId ? ctx.nearVendors.get(meal.vendorId) : undefined;
      if (!meal.vendorId) {
        problems.push(`${where}: a vendor meal needs a vendorId.`);
        continue;
      }
      if (!vendor) {
        problems.push(`${where}: vendor ${meal.vendorId} does not exist or is not near the eater.`);
        continue;
      }
      if (!openForSlot(vendor, meal.slot, ctx.weekday)) problems.push(`${where}: vendor ${meal.vendorId} is not open for ${meal.slot} today.`);
      if (!meal.menuItemIds?.length) problems.push(`${where}: no menu items chosen.`);
      for (const id of meal.menuItemIds ?? []) {
        const item = ctx.items.get(id);
        if (!item) {
          problems.push(`${where}: menu item ${id} does not exist.`);
          continue;
        }
        if (item.vendorId !== meal.vendorId) problems.push(`${where}: ${item.name} (${id}) is not sold by vendor ${meal.vendorId}.`);
        if (!item.availableToday) problems.push(`${where}: ${item.name} (${id}) is not available today.`);
        if (!item.mealSlots.includes(meal.slot)) problems.push(`${where}: ${item.name} (${id}) is not served for ${meal.slot}.`);
        const clash = itemClashes(item, avoid, ctx.avoidOther);
        if (clash.length) problems.push(`${where}: ${item.name} (${id}) may contain ${clash.join(", ")}, which the eater avoids.`);
        total += item.priceNgn;
        checked += item.priceState === "stale" ? Math.ceil(item.priceNgn * (1 + STALE_CUSHION)) : item.priceNgn;
      }
    } else {
      const recipe = meal.recipeId ? ctx.recipes.get(meal.recipeId) : undefined;
      if (!recipe) {
        problems.push(`${where}: home recipe ${meal.recipeId ?? "(none)"} does not exist.`);
        continue;
      }
      if (!ctx.homeCookSlots.includes(meal.slot)) problems.push(`${where}: the eater does not cook ${meal.slot} at home.`);
      if (!recipe.meal_slots.includes(meal.slot)) problems.push(`${where}: recipe ${meal.recipeId} is not for ${meal.slot}.`);
      const clash = recipeClashes(recipe, avoid, ctx.avoidOther);
      if (clash.length) problems.push(`${where}: recipe ${meal.recipeId} contains ${clash.join(", ")}, which the eater avoids.`);
      total += recipe.est_cost_per_portion_ngn;
      checked += recipe.est_cost_per_portion_ngn;
    }
  }

  const over = Math.max(0, checked - ctx.budgetNgn);
  return {
    ok: problems.length === 0,
    problems,
    totalNgn: total,
    checkedTotalNgn: checked,
    withinBudget: over === 0,
    overBudgetByNgn: over,
  };
}
