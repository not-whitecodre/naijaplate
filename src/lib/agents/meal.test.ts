import { describe, expect, it } from "vitest";
import { fakeClient } from "../model/fake";
import { optionsForSlot, planDay, replanMeals, type MealContext } from "./meal";
import type { EffectiveItem } from "../data/nearby";

// Tunde's world, cut down: Sade's (v7, breakfast), Mama Tola (v1), recipe r02 for dinner.
const item = (o: Partial<EffectiveItem> & Pick<EffectiveItem, "menuItemId" | "vendorId" | "name" | "priceNgn">): EffectiveItem => ({
  dishId: "d", portion: null, mealSlots: ["lunch", "dinner"], priceState: "fresh", availableToday: true,
  groups: ["staple"], flags: [], avoidTags: [], agentTagged: false, ...o,
});
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function ctx(): MealContext {
  return {
    today: "2026-12-18", areaName: "Tanke", activityLevel: "moderate",
    vendorNames: new Map([["v1", { name: "Mama Tola's Kitchen", distance: "Same area" }], ["v7", { name: "Sade's", distance: "Same area" }]]),
    recipeInfo: new Map([["r02", { name: "Yam with egg and vegetable sauce", groups: ["staple", "animal_protein", "vegetable"], flags: ["oily"], minutes: 30 }]]),
    gate: {
      budgetNgn: 4000, mealSlots: ["breakfast", "lunch", "dinner"], homeCookSlots: ["dinner"], avoidTags: [], weekday: "Fri",
      nearVendors: new Map([
        ["v1", { open_days: days, open_from: "07:00", open_to: "20:00" }],
        ["v7", { open_days: days, open_from: "06:30", open_to: "10:30" }],
      ]),
      items: new Map([
        item({ menuItemId: "m35", vendorId: "v7", name: "Pap (ogi)", priceNgn: 250, mealSlots: ["breakfast"] }),
        item({ menuItemId: "m36", vendorId: "v7", name: "Akara", priceNgn: 450, mealSlots: ["breakfast"], groups: ["legume"], flags: ["fried"] }),
        item({ menuItemId: "m01", vendorId: "v1", name: "Jollof rice", priceNgn: 1000 }),
        item({ menuItemId: "m02", vendorId: "v1", name: "White rice and tomato stew", priceNgn: 900 }),
        item({ menuItemId: "m07", vendorId: "v1", name: "Boiled egg", priceNgn: 200, groups: ["animal_protein"], avoidTags: ["egg"] }),
      ].map((i) => [i.menuItemId, i])),
      recipes: new Map([["r02", { meal_slots: ["breakfast", "dinner"], avoid_tags: ["egg"], est_cost_per_portion_ngn: 900 }]]),
    },
  } as MealContext;
}

const call = (id: string, name: string, args: unknown) => ({ toolCalls: [{ id, name, arguments: JSON.stringify(args) }] });
const plan = [
  { slot: "breakfast", source: "vendor", vendorId: "v7", menuItemIds: ["m35", "m36"], reason: "Pap and akara." },
  { slot: "lunch", source: "vendor", vendorId: "v1", menuItemIds: ["m01", "m07"], reason: "Jollof with egg." },
  { slot: "dinner", source: "home", recipeId: "r02", reason: "Yam and egg sauce." },
];
const report = { balanceReport: "Covers staples and protein.", summary: "A good day." };

describe("optionsForSlot", () => {
  it("lists only open vendors, available items for that meal, and allowed recipes", () => {
    const c = ctx();
    expect(optionsForSlot(c, "breakfast").vendors.map((v) => v.vendorId)).toEqual(["v1", "v7"].filter((v) => v === "v7"));
    expect(optionsForSlot(c, "breakfast").homeRecipes).toEqual([]); // he does not cook breakfast
    expect(optionsForSlot(c, "dinner").homeRecipes.map((r) => r.recipeId)).toEqual(["r02"]);
  });
  it("hides sold-out items and foods the eater avoids", () => {
    const c = ctx();
    c.gate.items.set("m01", { ...c.gate.items.get("m01")!, availableToday: false });
    c.gate.avoidTags = ["egg"];
    const lunch = optionsForSlot(c, "lunch").vendors[0].items.map((i) => i.menuItemId);
    expect(lunch).toEqual(["m02"]);
    expect(optionsForSlot(c, "dinner").homeRecipes).toEqual([]);
  });
});

describe("planDay", () => {
  it("saves a plan the agent checked, with its reasons and the exact total", async () => {
    const client = fakeClient([
      call("1", "find_options", { slot: "lunch" }),
      call("2", "check_facts", { meals: plan }),
      call("3", "save_plan", { meals: plan, ...report }),
      { content: "Done." },
    ]);
    const r = await planDay(client, ctx());
    expect(r.saved?.gate.totalNgn).toBe(250 + 450 + 1000 + 200 + 900);
    expect(r.saved?.meals[1].reason).toBe("Jollof with egg.");
    expect(r.steps.map((s) => s.tool)).toEqual(["find_options", "check_facts", "save_plan"]);
  });

  it("refuses to save a plan that breaks a fact, and the agent can fix it", async () => {
    const bad = [{ ...plan[1], menuItemIds: ["m99"] }];
    const client = fakeClient([
      call("1", "save_plan", { meals: bad, ...report }),
      call("2", "save_plan", { meals: plan, ...report }),
      { content: "Fixed." },
    ]);
    const r = await planDay(client, ctx());
    expect(r.steps[0].result).toMatchObject({ saved: false });
    expect(r.saved?.meals).toHaveLength(3);
  });

  it("makes the agent try twice to get under budget, then accepts an honest explanation", async () => {
    const c = ctx();
    c.gate.budgetNgn = 1500;
    const missing = { missing: "Over budget by ₦1,300; no cheaper plan.", stretchSuggestion: "x" };
    const client = fakeClient([
      call("1", "save_plan", { meals: plan, ...report }),
      call("2", "save_plan", { meals: plan, ...report, ...missing }), // explained, but still pushed back once
      call("3", "save_plan", { meals: plan, ...report, ...missing }),
      { content: "Saved honestly." },
    ]);
    const r = await planDay(client, c);
    expect(r.steps[0].result).toMatchObject({ saved: false });
    expect(r.steps[1].result).toMatchObject({ saved: false });
    expect(r.saved?.missing).toMatch(/Over budget/);
  });

  it("reminds the agent twice to save, then saves nothing if it never does", async () => {
    const client = fakeClient([{ content: "Here is a plan: jollof." }, { content: "Jollof." }, { content: "Jollof again." }]);
    const r = await planDay(client, ctx());
    expect(client.calls).toHaveLength(3);
    expect(r.saved).toBeNull();
  });
});

describe("replanMeals", () => {
  const kept = [plan[0], plan[2]] as Parameters<typeof replanMeals>[2]["kept"];
  it("changes only the affected meal and keeps the others exactly", async () => {
    const c = ctx();
    c.gate.items.set("m01", { ...c.gate.items.get("m01")!, availableToday: false });
    const newLunch = { slot: "lunch", source: "vendor", vendorId: "v1", menuItemIds: ["m02", "m07"], reason: "Rice and stew instead.", changeNote: "Jollof rice sold out today" };
    const client = fakeClient([
      // tries to sneak in a new breakfast too: ignored by the merge
      call("1", "save_plan", { meals: [newLunch, { ...plan[0], menuItemIds: ["m35"] }], ...report }),
      call("2", "save_plan", { meals: [newLunch], ...report }),
      { content: "Lunch changed." },
    ]);
    const r = await replanMeals(client, c, { change: "Jollof rice sold out", slots: ["lunch"], kept, keptCostNgn: 1600, keptDescription: "" });
    expect(r.steps[0].result).toMatchObject({ saved: false });
    expect(r.saved?.meals.map((m) => m.slot)).toEqual(["breakfast", "dinner", "lunch"]);
    expect(r.saved?.meals.find((m) => m.slot === "breakfast")?.menuItemIds).toEqual(["m35", "m36"]);
    expect(r.saved?.meals.find((m) => m.slot === "lunch")?.changeNote).toBe("Jollof rice sold out today");
  });
});

describe("save_plan text fields", () => {
  it('treats "None" in missing and stretchSuggestion as empty', async () => {
    const client = fakeClient([
      { toolCalls: [{ id: "1", name: "save_plan", arguments: JSON.stringify({ meals: plan, ...report, missing: "None", stretchSuggestion: "N/A." }) }] },
      { content: "ok" },
    ]);
    const r = await planDay(client, ctx());
    expect(r.saved?.missing).toBeNull();
    expect(r.saved?.stretchSuggestion).toBeNull();
  });
});
