import { describe, expect, it, vi } from "vitest";
import { fakeClient } from "../model/fake";
import { answerQuestion } from "./chat";
import type { MealContext } from "./meal";
import type { MealPlan } from "../contract";

const ctx = {
  today: "2026-12-18",
  areaName: "Tanke",
  activityLevel: null,
  gate: { weekday: "Fri", budgetNgn: 1500, mealSlots: ["breakfast", "dinner"], homeCookSlots: [], avoidTags: [], nearVendors: new Map(), items: new Map(), recipes: new Map() },
  vendorNames: new Map(),
  recipeInfo: new Map(),
} as unknown as MealContext;

const plan: MealPlan = {
  planId: "p1", planDate: "2026-12-18", budgetNgn: 1500, totalCostNgn: 1150,
  meals: [
    { slot: "breakfast", source: "vendor", vendorId: "v7", vendorName: "Sade's", recipeId: null, items: [{ name: "Pap", priceNgn: 250, groups: ["staple"], portion: null, availableNow: true }], costNgn: 250, reason: "r", changeNote: null, confirmWithVendor: false },
    { slot: "dinner", source: "vendor", vendorId: "v1", vendorName: "Mama Tola's", recipeId: null, items: [{ name: "Boiled egg", priceNgn: 200, groups: ["animal_protein"], portion: null, availableNow: true }], costNgn: 200, reason: "r", changeNote: null, confirmWithVendor: false },
  ],
  groupsCovered: ["staple"], balanceReport: "b", summary: "s", missing: null, stretchSuggestion: null, generatedBy: "m", createdAt: "",
} as unknown as MealPlan;

const call = (name: string, args: unknown) => ({ toolCalls: [{ id: "1", name, arguments: JSON.stringify(args) }] });

describe("answerQuestion", () => {
  it("answers a question without changing the plan", async () => {
    const changeMeals = vi.fn();
    const r = await answerQuestion(fakeClient([{ content: "Because the budget went to dinner." }]), { ctx, plan, history: [], question: "why no fruit?", changeMeals });
    expect(r.reply).toBe("Because the budget went to dinner.");
    expect(r.changed).toBe(false);
    expect(changeMeals).not.toHaveBeenCalled();
  });

  it("changes only the meals asked, through change_meals", async () => {
    const changeMeals = vi.fn().mockResolvedValue({ ok: true, summary: "dinner: Moi moi" });
    const r = await answerQuestion(fakeClient([call("change_meals", { slots: ["dinner"], request: "swap the egg" }), { content: "Dinner is now moi moi." }]), {
      ctx, plan, history: [], question: "swap the egg", changeMeals,
    });
    expect(changeMeals).toHaveBeenCalledWith(["dinner"], "swap the egg");
    expect(r.changed).toBe(true);
  });

  it("refuses a meal that is not in the plan, and allows only one change per message", async () => {
    const changeMeals = vi.fn().mockResolvedValue({ ok: true, summary: "ok" });
    const client = fakeClient([
      call("change_meals", { slots: ["lunch"], request: "x" }),
      call("change_meals", { slots: ["dinner"], request: "x" }),
      call("change_meals", { slots: ["breakfast"], request: "x" }),
      { content: "Done." },
    ]);
    const r = await answerQuestion(client, { ctx, plan, history: [], question: "x", changeMeals });
    expect(changeMeals).toHaveBeenCalledTimes(1);
    expect(r.run.steps.map((s) => (s.result as { summary?: string })?.summary ?? s.ok)).toEqual(["There is no lunch in today's plan.", "ok", "The plan was already changed for this message."]);
  });
});
