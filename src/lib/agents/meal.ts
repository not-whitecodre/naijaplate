// The eater meal agent: tools, the run, and the replan.
// The model decides the plan and writes every word. Code only fetches facts
// (find_options), checks facts (check_facts) and refuses to save a plan that fails.

import { z } from "zod";
import { runAgentLoop, type AgentStep, type AgentTool } from "../model/agent-loop";
import type { ModelClient } from "../model/types";
import { checkFacts, itemClashes, openForSlot, recipeClashes, type DraftMeal, type GateContext, type GateResult } from "../gate";
import type { FoodGroup, MealSlot } from "../contract";
import { MEAL_SYSTEM, optionsPrompt, mealUserPrompt, replanUserPrompt } from "./meal-prompt";

const SAVE_REMINDER = "You have not saved the plan yet. Nothing is shown to the person until you call save_plan. Call check_facts if needed, then save_plan now.";
const FINAL_STEP_HINT = "You are almost out of steps. Call save_plan now with your best plan that passed check_facts. If none passed within budget, save the closest valid one and explain in missing.";

export interface MealContext {
  gate: GateContext;
  today: string;
  areaName: string;
  activityLevel: string;
  vendorNames: Map<string, { name: string; distance: string }>;
  recipeInfo: Map<string, { name: string; groups: FoodGroup[]; flags: string[]; minutes: number }>;
}

const Slot = z.enum(["breakfast", "lunch", "dinner", "snack"]);
const DraftMealSchema = z.object({
  slot: Slot,
  source: z.enum(["vendor", "home"]),
  vendorId: z.string().optional(),
  menuItemIds: z.array(z.string()).optional(),
  recipeId: z.string().optional(),
});
const SavedMealSchema = DraftMealSchema.extend({
  reason: z.string().min(1),
  changeNote: z.string().nullish(),
  confirmWithVendor: z.boolean().optional(),
});
// Models sometimes write "None" or "N/A" instead of leaving a field out.
const optionalText = z
  .string()
  .nullish()
  .transform((v) => (v == null || /^\s*(none|n\/?a|nothing|null|-)?\.?\s*$/i.test(v) ? null : v.trim()));
const SavePlanSchema = z.object({
  meals: z.array(SavedMealSchema).min(1),
  balanceReport: z.string().min(1),
  summary: z.string().min(1),
  missing: optionalText,
  stretchSuggestion: optionalText,
});
export type SavePlanInput = z.output<typeof SavePlanSchema>;
export type SavedMeal = z.infer<typeof SavedMealSchema>;

export interface PlanToSave extends SavePlanInput {
  gate: GateResult;
}

export interface MealRunOutcome {
  saved: PlanToSave | null;
  steps: AgentStep[];
  model: string;
  tokens: number;
  ms: number;
  revisions: number;
  finalText: string | null;
}

const draftMealsJsonSchema = {
  type: "array",
  items: {
    type: "object",
    properties: {
      slot: { type: "string", enum: ["breakfast", "lunch", "dinner", "snack"] },
      source: { type: "string", enum: ["vendor", "home"] },
      vendorId: { type: "string", description: "For vendor meals" },
      menuItemIds: { type: "array", items: { type: "string" }, description: "For vendor meals: one or more items from that vendor" },
      recipeId: { type: "string", description: "For home meals" },
    },
    required: ["slot", "source"],
  },
};

/** What find_options returns for one meal: facts only, no judgement. */
export function optionsForSlot(ctx: MealContext, slot: MealSlot) {
  const avoid = new Set(ctx.gate.avoidTags);
  const vendors = [...ctx.gate.nearVendors.entries()]
    .filter(([, v]) => openForSlot(v, slot, ctx.gate.weekday))
    .map(([vendorId]) => {
      const items = [...ctx.gate.items.values()].filter(
        (i) => i.vendorId === vendorId && i.availableToday && i.mealSlots.includes(slot) && itemClashes(i, avoid, ctx.gate.avoidOther).length === 0,
      );
      return {
        vendorId,
        vendor: ctx.vendorNames.get(vendorId)?.name,
        distance: ctx.vendorNames.get(vendorId)?.distance,
        items: items.map((i) => ({
          menuItemId: i.menuItemId,
          name: i.name,
          portion: i.portion,
          priceNgn: i.priceNgn,
          priceMayHaveChanged: i.priceState === "stale",
          groups: i.groups,
          flags: i.flags,
          avoidTags: i.avoidTags,
        })),
      };
    })
    .filter((v) => v.items.length > 0);
  const recipes = ctx.gate.homeCookSlots.includes(slot)
    ? [...ctx.gate.recipes.entries()]
        .filter(([, r]) => r.meal_slots.includes(slot) && recipeClashes(r, avoid, ctx.gate.avoidOther).length === 0)
        .map(([recipeId, r]) => ({
          recipeId,
          name: ctx.recipeInfo.get(recipeId)?.name,
          estCostNgn: r.est_cost_per_portion_ngn,
          groups: ctx.recipeInfo.get(recipeId)?.groups,
          flags: ctx.recipeInfo.get(recipeId)?.flags,
          minutes: ctx.recipeInfo.get(recipeId)?.minutes,
        }))
    : [];
  return { slot, vendors, homeRecipes: recipes, note: vendors.length || recipes.length ? undefined : `Nothing nearby for ${slot} today.` };
}

function buildTools(
  ctx: MealContext,
  allowedSlots: MealSlot[],
  gateFor: (meals: DraftMeal[]) => GateResult,
  onSave: (p: PlanToSave) => void,
  counters: { checks: number; overBudget?: number },
): AgentTool<any>[] { // eslint-disable-line @typescript-eslint/no-explicit-any
  const findOptions: AgentTool<{ slot: MealSlot }> = {
    def: {
      name: "find_options",
      description: "List what this person can have for one meal: nearby vendors open for it, with their available items and today's prices, and home recipes if they cook that meal.",
      parameters: { type: "object", properties: { slot: { type: "string", enum: allowedSlots } }, required: ["slot"] },
    },
    args: z.object({ slot: Slot }),
    run: async ({ slot }) => (allowedSlots.includes(slot) ? optionsForSlot(ctx, slot) : { error: `You may only plan: ${allowedSlots.join(", ")}.` }),
  };
  const check: AgentTool<{ meals: DraftMeal[] }> = {
    def: {
      name: "check_facts",
      description: "Check a draft plan's hard facts (ids exist, nothing avoided, available, open, near, budget). Returns the exact total from database prices, or a list of problems. It does not judge balance.",
      parameters: { type: "object", properties: { meals: draftMealsJsonSchema }, required: ["meals"] },
    },
    args: z.object({ meals: z.array(DraftMealSchema) }),
    run: async ({ meals }) => {
      counters.checks++;
      return gateFor(meals);
    },
  };
  const save: AgentTool<SavePlanInput> = {
    def: {
      name: "save_plan",
      description: "Save the final plan. Only works if the plan passes check_facts. Include a reason for every meal and your balance report for the whole day.",
      parameters: {
        type: "object",
        properties: {
          meals: {
            type: "array",
            items: {
              ...draftMealsJsonSchema.items,
              properties: {
                ...draftMealsJsonSchema.items.properties,
                reason: { type: "string", description: "Why this meal, in one or two plain sentences" },
                changeNote: { type: "string", description: "Only when re-planning: what changed" },
                confirmWithVendor: { type: "boolean" },
              },
              required: ["slot", "source", "reason"],
            },
          },
          balanceReport: { type: "string", description: "What the day covers and what it does not, against the guidance, in plain words" },
          summary: { type: "string", description: "One or two sentences about the day" },
          missing: { type: "string", description: "Honest note on what the budget could not cover, or omit if nothing" },
          stretchSuggestion: { type: "string", description: "One small paid improvement with its real cost, or omit" },
        },
        required: ["meals", "balanceReport", "summary"],
      },
    },
    args: SavePlanSchema,
    run: async (input) => {
      const result = gateFor(input.meals);
      if (!result.ok) return { saved: false, problems: result.problems };
      if (!result.withinBudget) {
        // The budget is the point of the app. Even with an explanation, make the model try to get under it twice first
        // (some models give up and write "missing" at the first sight of a number over the line).
        counters.overBudget = (counters.overBudget ?? 0) + 1;
        if (counters.overBudget <= 2) {
          return { saved: false, problems: [`Over budget by ₦${result.overBudgetByNgn}. Swap the dearest item for a cheaper one from find_options, or drop a paid extra, and save again. Only if nothing cheaper can make a valid plan, save the closest one and explain in "missing".`] };
        }
        if (!input.missing) {
          return { saved: false, problems: [`Over budget by ₦${result.overBudgetByNgn}. Find a cheaper valid plan, or if none exists, save the closest one and explain in "missing".`] };
        }
      }
      onSave({ ...input, gate: result });
      return { saved: true, totalNgn: result.totalNgn };
    },
  };
  return [findOptions, check, save];
}

/** Plan a whole day. Throws ModelOfflineError if the model is unreachable. */
export async function planDay(client: ModelClient, ctx: MealContext): Promise<MealRunOutcome> {
  let saved: PlanToSave | null = null;
  const counters = { checks: 0 };
  const tools = buildTools(ctx, ctx.gate.mealSlots, (m) => checkFacts(m, ctx.gate), (p) => (saved = p), counters);
  const run = await runAgentLoop({
    client,
    system: MEAL_SYSTEM,
    messages: [
      {
        role: "user",
        content: mealUserPrompt({
          today: ctx.today, weekday: ctx.gate.weekday, areaName: ctx.areaName, budgetNgn: ctx.gate.budgetNgn,
          mealSlots: ctx.gate.mealSlots, homeCookSlots: ctx.gate.homeCookSlots, avoidTags: ctx.gate.avoidTags, avoidOther: ctx.gate.avoidOther, activityLevel: ctx.activityLevel,
        }) + optionsPrompt(ctx.gate.mealSlots.map((slot) => optionsForSlot(ctx, slot))),
      },
    ],
    tools,
    maxSteps: 12,
    finalStepHint: FINAL_STEP_HINT,
    mustCall: { tool: "save_plan", reminder: SAVE_REMINDER },
    stopAfter: "save_plan",
  });
  return { saved, steps: run.steps, model: run.model, tokens: run.tokens, ms: run.ms, revisions: Math.max(0, counters.checks - 1), finalText: run.finalText };
}

/**
 * Re-plan only some meals after a change. Kept meals are fixed by code: the
 * agent cannot touch them, and the gate checks the whole merged day.
 */
export async function replanMeals(
  client: ModelClient,
  ctx: MealContext,
  opts: { change: string; slots: MealSlot[]; kept: SavedMeal[]; keptCostNgn: number; keptDescription: string },
): Promise<MealRunOutcome> {
  let saved: PlanToSave | null = null;
  const counters = { checks: 0 };
  const merge = (meals: DraftMeal[]) => [...opts.kept, ...meals.filter((m) => opts.slots.includes(m.slot))];
  const gateFor = (meals: DraftMeal[]) => {
    const wrongSlot = meals.filter((m) => !opts.slots.includes(m.slot));
    const r = checkFacts(merge(meals), ctx.gate);
    if (wrongSlot.length) return { ...r, ok: false, problems: [...r.problems, `Only re-plan ${opts.slots.join(", ")}.`] };
    return r;
  };
  const tools = buildTools(
    ctx,
    opts.slots,
    gateFor,
    (p) => (saved = { ...p, meals: [...opts.kept, ...p.meals.filter((m) => opts.slots.includes(m.slot))] }),
    counters,
  );
  const run = await runAgentLoop({
    client,
    system: MEAL_SYSTEM,
    messages: [
      {
        role: "user",
        content:
          mealUserPrompt({
            today: ctx.today, weekday: ctx.gate.weekday, areaName: ctx.areaName, budgetNgn: ctx.gate.budgetNgn,
            mealSlots: ctx.gate.mealSlots, homeCookSlots: ctx.gate.homeCookSlots, avoidTags: ctx.gate.avoidTags, avoidOther: ctx.gate.avoidOther, activityLevel: ctx.activityLevel,
          }) +
          "\n\n" +
          replanUserPrompt({ change: opts.change, slots: opts.slots, kept: opts.keptDescription, budgetLeftNgn: ctx.gate.budgetNgn - opts.keptCostNgn }) +
          optionsPrompt(opts.slots.map((slot) => optionsForSlot(ctx, slot))),
      },
    ],
    tools,
    maxSteps: 12,
    finalStepHint: FINAL_STEP_HINT,
    mustCall: { tool: "save_plan", reminder: SAVE_REMINDER },
    stopAfter: "save_plan",
  });
  return { saved, steps: run.steps, model: run.model, tokens: run.tokens, ms: run.ms, revisions: Math.max(0, counters.checks - 1), finalText: run.finalText };
}
