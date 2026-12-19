import "server-only";
import { getModelClient, ModelOfflineError, ModelShapeError } from "../model";
import { currentPlan, currentPlanDraft, eaterProfile, loadMealContext, recordRun, savePlan } from "../data/plans";
import { lagosToday } from "../time";
import { planDay, replanMeals, type MealRunOutcome, type SavedMeal } from "./meal";
import type { MealSlot, PlanResponse } from "../contract";

const offlineMessage = (hasPlan: boolean) =>
  hasPlan
    ? "The planner is offline right now. Today's plan below is the last one it made, and nothing has been changed."
    : "The planner is offline right now, so there is no plan yet. Please try again in a little while.";
const failedMessage = (hasPlan: boolean) =>
  hasPlan
    ? "The planner could not finish a new plan this time. Today's plan below is unchanged."
    : "The planner could not finish a plan this time. Please try again in a moment.";

// One run per eater at a time (per server instance). A second request waits for the first.
const running = new Map<string, Promise<PlanResponse>>();
function once(userId: string, fn: () => Promise<PlanResponse>): Promise<PlanResponse> {
  const existing = running.get(userId);
  if (existing) return existing;
  const p = fn().finally(() => running.delete(userId));
  running.set(userId, p);
  return p;
}

async function lastPlan(userId: string) {
  // Today's plan, else nothing (an older day's plan is not shown as today's).
  return currentPlan(userId, lagosToday());
}

async function finish(userId: string, trigger: string, startedAt: Date, run: () => Promise<{ outcome: MealRunOutcome; save: (runId: string) => Promise<void> }>): Promise<PlanResponse> {
  try {
    const { outcome, save } = await run();
    if (!outcome.saved) {
      await recordRun({ userId, trigger, outcome: "failed", run: outcome, error: "Agent did not save a plan that passed the facts gate.", startedAt });
      const last = await lastPlan(userId);
      return { status: "offline", message: failedMessage(Boolean(last)), lastPlan: last };
    }
    const runId = await recordRun({ userId, trigger, outcome: outcome.saved.missing ? "partial" : "ok", run: outcome, startedAt });
    await save(runId);
    const plan = await currentPlan(userId);
    return plan ? { status: "ok", plan } : { status: "offline", message: failedMessage(false), lastPlan: null };
  } catch (e) {
    const offline = e instanceof ModelOfflineError || e instanceof ModelShapeError;
    if (!offline) throw e;
    console.error("[meal agent]", (e as Error).message);
    await recordRun({ userId, trigger, outcome: "offline", error: (e as Error).message, startedAt }).catch(() => undefined);
    const last = await lastPlan(userId);
    return { status: "offline", message: offlineMessage(Boolean(last)), lastPlan: last };
  }
}

/** Today's plan for an eater. Asks the agent only if there is none yet, or when forced. */
/** Today's saved plan if there is one. Never starts the agent. */
export async function peekPlan(userId: string): Promise<PlanResponse> {
  if (!(await eaterProfile(userId))) return { status: "no_profile" };
  const existing = await currentPlan(userId);
  return existing ? { status: "ok", plan: existing } : { status: "none" };
}

export async function todayPlan(userId: string, opts: { force?: boolean; trigger?: string } = {}): Promise<PlanResponse> {
  const profile = await eaterProfile(userId);
  if (!profile) return { status: "no_profile" };
  if (!opts.force) {
    const existing = await currentPlan(userId);
    if (existing) return { status: "ok", plan: existing };
  }
  return once(userId, () =>
    finish(userId, opts.trigger ?? (opts.force ? "manual" : "first_open_today"), new Date(), async () => {
      const client = getModelClient();
      const ctx = await loadMealContext(profile);
      const outcome = await planDay(client, ctx);
      return { outcome, save: async (runId) => void (await savePlan(userId, ctx, outcome.saved!, outcome.model, runId)) };
    }),
  );
}

/**
 * Re-plan the meals in today's plan that used a menu item that changed.
 * Returns null when no meal used it.
 */
export async function replanForItem(userId: string, menuItemId: string, change: string): Promise<PlanResponse | null> {
  const draft = await currentPlanDraft(userId);
  if (!draft) return null;
  const affected = draft.planned_meals.filter((m) => m.planned_items.some((i) => i.menu_item_id === menuItemId));
  if (!affected.length) return null;
  return replanSlots(userId, affected.map((m) => m.slot) as MealSlot[], change, "vendor_change");
}

/** Re-plan only the given meals of today's plan; the other meals are locked. */
export async function replanSlots(userId: string, slots: MealSlot[], change: string, trigger: string): Promise<PlanResponse | null> {
  const draft = await currentPlanDraft(userId);
  if (!draft) return null;
  const profile = await eaterProfile(userId);
  if (!profile) return null;
  const keptRows = draft.planned_meals.filter((m) => !slots.includes(m.slot));
  const kept: SavedMeal[] = keptRows.map((m) => ({
    slot: m.slot,
    source: m.source,
    vendorId: m.vendor_id ?? undefined,
    recipeId: m.recipe_id ?? undefined,
    menuItemIds: m.planned_items.map((i) => i.menu_item_id).filter((x): x is string => Boolean(x)),
    reason: m.reason_text ?? "",
    changeNote: m.change_note,
    confirmWithVendor: m.confirm_with_vendor,
  }));
  const keptCost = keptRows.reduce((s, m) => s + m.cost_ngn, 0);
  const keptDescription = keptRows.map((m) => `- ${m.slot}: ${m.planned_items.map((i) => i.display_name).join(" + ")} (₦${m.cost_ngn})`).join("\n") || "- (none)";

  return once(userId, () =>
    finish(userId, trigger, new Date(), async () => {
      const client = getModelClient();
      const ctx = await loadMealContext(profile);
      const outcome = await replanMeals(client, ctx, { change, slots, kept, keptCostNgn: keptCost, keptDescription });
      return { outcome, save: async (runId) => void (await savePlan(userId, ctx, outcome.saved!, outcome.model, runId)) };
    }),
  );
}
