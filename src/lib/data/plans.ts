import "server-only";
import { db, must } from "../db";
import { lagosNow, lagosToday } from "../time";
import { distanceLabel, effectiveItems, vendorsNear } from "./nearby";
import type { MealContext, PlanToSave, MealRunOutcome } from "../agents/meal";
import type { AvoidTag, FoodGroup, MealPlan, MealSlot, PlannedMeal } from "../contract";

type Profile = {
  user_id: string;
  area_id: string;
  daily_budget_ngn: number;
  meal_slots: MealSlot[];
  home_cooking: string;
  home_cook_slots: MealSlot[];
  avoid_tags: AvoidTag[];
  avoid_other: string[] | null;
  activity_level: string;
  areas: { name: string };
};

export async function eaterProfile(userId: string): Promise<Profile | null> {
  const rows = must(
    await db()
      .from("eater_profiles")
      .select("user_id, area_id, daily_budget_ngn, meal_slots, home_cooking, home_cook_slots, avoid_tags, avoid_other, activity_level, areas(name)")
      .eq("user_id", userId)
      .limit(1),
  ) as unknown as Profile[];
  return rows[0] ?? null;
}

/** Everything the meal agent and the facts gate need. No names, emails, landmarks or coordinates. */
export async function loadMealContext(p: Profile, at = new Date()): Promise<MealContext> {
  const near = await vendorsNear(p.area_id, at);
  const items = await effectiveItems({ vendorIds: near.map((n) => n.vendor.vendor_id) }, at);
  const recipes = must(
    await db().from("home_recipes").select("recipe_id, name, meal_slots, groups, flags, avoid_tags, ingredients, est_cost_per_portion_ngn, minutes"),
  ) as { recipe_id: string; name: string; meal_slots: MealSlot[]; groups: FoodGroup[]; flags: string[]; avoid_tags: AvoidTag[]; ingredients: string; est_cost_per_portion_ngn: number; minutes: number }[];

  return {
    today: lagosToday(at),
    areaName: p.areas.name,
    activityLevel: p.activity_level,
    vendorNames: new Map(near.map((n) => [n.vendor.vendor_id, { name: n.vendor.business_name, distance: distanceLabel(n.walkMinutes) }])),
    recipeInfo: new Map(recipes.map((r) => [r.recipe_id, { name: r.name, groups: r.groups, flags: r.flags, minutes: r.minutes }])),
    gate: {
      budgetNgn: p.daily_budget_ngn,
      mealSlots: p.meal_slots,
      homeCookSlots: p.home_cooking === "never" ? [] : p.home_cook_slots,
      avoidTags: p.avoid_tags,
      avoidOther: p.avoid_other ?? [],
      weekday: lagosNow(at).weekday,
      nearVendors: new Map(near.map((n) => [n.vendor.vendor_id, n.vendor])),
      items: new Map(items.map((i) => [i.menuItemId, i])),
      recipes: new Map(recipes.map((r) => [r.recipe_id, r])),
    },
  };
}

export async function recordRun(r: {
  userId: string;
  trigger: string;
  outcome: "ok" | "partial" | "offline" | "failed";
  run?: MealRunOutcome;
  error?: string;
  startedAt: Date;
}): Promise<string> {
  const rows = must(
    await db()
      .from("agent_runs")
      .insert({
        agent_kind: "eater_meal",
        user_id: r.userId,
        trigger: r.trigger,
        mode: "agent_loop",
        model_name: r.run?.model ?? null,
        steps: r.run?.steps ?? [],
        revisions_used: r.run?.revisions ?? 0,
        outcome: r.outcome,
        error: r.error?.slice(0, 500) ?? null,
        tokens_used: r.run?.tokens ?? null,
        started_at: r.startedAt.toISOString(),
        finished_at: new Date().toISOString(),
      })
      .select("run_id"),
  ) as { run_id: string }[];
  return rows[0].run_id;
}

/**
 * Save a plan that passed the gate. Prices and names are copied from the
 * database, never from the model's text. The new plan is written in full first,
 * then swapped in as current, so a failure never leaves a half-written plan showing.
 */
export async function savePlan(userId: string, ctx: MealContext, plan: PlanToSave, model: string, runId: string): Promise<string> {
  const groups = new Set<FoodGroup>();
  const mealRows = plan.meals.map((m, position) => {
    const items =
      m.source === "vendor"
        ? (m.menuItemIds ?? []).map((id) => {
            const it = ctx.gate.items.get(id)!;
            it.groups.forEach((g) => groups.add(g));
            return { menu_item_id: id, recipe_id: null, display_name: it.name, price_ngn: it.priceNgn, groups: it.groups, stale: it.priceState === "stale" };
          })
        : [
            (() => {
              const r = ctx.gate.recipes.get(m.recipeId!)!;
              const info = ctx.recipeInfo.get(m.recipeId!)!;
              info.groups.forEach((g) => groups.add(g));
              return { menu_item_id: null, recipe_id: m.recipeId!, display_name: info.name, price_ngn: r.est_cost_per_portion_ngn, groups: info.groups, stale: false };
            })(),
          ];
    return { m, position, items };
  });

  const planRow = must(
    await db()
      .from("meal_plans")
      .insert({
        user_id: userId,
        plan_date: ctx.today,
        status: "replaced", // swapped to current below
        total_cost_ngn: plan.gate.totalNgn,
        budget_ngn: ctx.gate.budgetNgn,
        groups_covered: [...groups],
        balance_report_text: plan.balanceReport,
        summary_text: plan.summary,
        missing_text: plan.missing ?? null,
        stretch_text: plan.stretchSuggestion ?? null,
        facts_check_result: plan.gate,
        generated_by: model,
        run_id: runId,
      })
      .select("plan_id"),
  ) as { plan_id: string }[];
  const planId = planRow[0].plan_id;

  for (const { m, position, items } of mealRows) {
    const meal = must(
      await db()
        .from("planned_meals")
        .insert({
          plan_id: planId,
          slot: m.slot,
          source: m.source,
          vendor_id: m.source === "vendor" ? m.vendorId : null,
          recipe_id: m.source === "home" ? m.recipeId : null,
          cost_ngn: items.reduce((s, i) => s + i.price_ngn, 0),
          price_state: items.some((i) => i.stale) ? "stale" : "fresh",
          reason_text: m.reason,
          change_note: m.changeNote ?? null,
          confirm_with_vendor: Boolean(m.confirmWithVendor),
          position,
        })
        .select("planned_meal_id"),
    ) as { planned_meal_id: string }[];
    must(
      await db()
        .from("planned_items")
        .insert(items.map((i) => ({ menu_item_id: i.menu_item_id, recipe_id: i.recipe_id, display_name: i.display_name, price_ngn: i.price_ngn, groups: i.groups, planned_meal_id: meal[0].planned_meal_id }))),
    );
  }

  must(await db().from("meal_plans").update({ status: "replaced" }).eq("user_id", userId).eq("plan_date", ctx.today).eq("status", "current"));
  must(await db().from("meal_plans").update({ status: "current" }).eq("plan_id", planId));
  return planId;
}

type PlanRow = {
  plan_id: string;
  plan_date: string;
  budget_ngn: number;
  total_cost_ngn: number;
  groups_covered: FoodGroup[];
  balance_report_text: string | null;
  summary_text: string | null;
  missing_text: string | null;
  stretch_text: string | null;
  generated_by: string;
  created_at: string;
  planned_meals: {
    slot: MealSlot;
    source: "vendor" | "home";
    vendor_id: string | null;
    recipe_id: string | null;
    cost_ngn: number;
    reason_text: string | null;
    change_note: string | null;
    confirm_with_vendor: boolean;
    position: number;
    vendors: { business_name: string } | null;
    planned_items: { menu_item_id: string | null; recipe_id: string | null; display_name: string; price_ngn: number; groups: FoodGroup[]; menu_items: { portion: string | null } | null }[];
  }[];
};

const SLOT_ORDER: MealSlot[] = ["breakfast", "lunch", "dinner", "snack"];

/** Today's current plan, or the latest earlier one if asked. */
export async function currentPlan(userId: string, date: string = lagosToday()): Promise<MealPlan | null> {
  const rows = must(
    await db()
      .from("meal_plans")
      .select(
        "plan_id, plan_date, budget_ngn, total_cost_ngn, groups_covered, balance_report_text, summary_text, missing_text, stretch_text, generated_by, created_at, planned_meals(slot, source, vendor_id, recipe_id, cost_ngn, reason_text, change_note, confirm_with_vendor, position, vendors(business_name), planned_items(menu_item_id, recipe_id, display_name, price_ngn, groups, menu_items(portion)))",
      )
      .eq("user_id", userId)
      .eq("plan_date", date)
      .eq("status", "current")
      .limit(1),
  ) as unknown as PlanRow[];
  const p = rows[0];
  if (!p) return null;
  const itemIds = p.planned_meals.flatMap((m) => m.planned_items.map((i) => i.menu_item_id)).filter((x): x is string => Boolean(x));
  const liveItems = new Map((itemIds.length ? await effectiveItems({ menuItemIds: itemIds }) : []).map((i) => [i.menuItemId, i]));
  const meals: PlannedMeal[] = [...p.planned_meals]
    .sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot) || a.position - b.position)
    .map((m) => ({
      slot: m.slot,
      source: m.source,
      vendorId: m.vendor_id,
      vendorName: m.vendors?.business_name ?? null,
      recipeId: m.recipe_id,
      items: m.planned_items.map((i) => ({
        name: i.display_name,
        priceNgn: i.price_ngn,
        groups: i.groups,
        portion: i.menu_items?.portion ?? null,
        availableNow: i.menu_item_id ? (liveItems.get(i.menu_item_id)?.availableToday ?? false) : true,
        imageUrl: i.menu_item_id ? (liveItems.get(i.menu_item_id)?.imageUrl ?? null) : null,
      })),
      costNgn: m.cost_ngn,
      reason: m.reason_text ?? "",
      changeNote: m.change_note,
      confirmWithVendor: m.confirm_with_vendor,
    }));
  return {
    planId: p.plan_id,
    planDate: p.plan_date,
    budgetNgn: p.budget_ngn,
    totalCostNgn: p.total_cost_ngn,
    meals,
    groupsCovered: p.groups_covered,
    balanceReport: p.balance_report_text ?? "",
    summary: p.summary_text ?? "",
    missing: p.missing_text,
    stretchSuggestion: p.stretch_text,
    generatedBy: p.generated_by,
    createdAt: p.created_at,
  };
}

/** The saved plan in the agent's own shape, for a replan. */
export async function currentPlanDraft(userId: string, date: string = lagosToday()) {
  const rows = must(
    await db()
      .from("meal_plans")
      .select("plan_id, total_cost_ngn, planned_meals(slot, source, vendor_id, recipe_id, cost_ngn, reason_text, change_note, confirm_with_vendor, planned_items(menu_item_id, display_name))")
      .eq("user_id", userId)
      .eq("plan_date", date)
      .eq("status", "current")
      .limit(1),
  ) as unknown as {
    plan_id: string;
    planned_meals: { slot: MealSlot; source: "vendor" | "home"; vendor_id: string | null; recipe_id: string | null; cost_ngn: number; reason_text: string | null; change_note: string | null; confirm_with_vendor: boolean; planned_items: { menu_item_id: string | null; display_name: string }[] }[];
  }[];
  return rows[0] ?? null;
}
