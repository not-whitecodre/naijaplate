import { describe, expect, it } from "vitest";
import { checkFacts, openForSlot, type DraftMeal, type GateContext } from "./gate";
import type { EffectiveItem } from "./data/nearby";

// Small fixture shaped like the sample data (Mama Tola v1 in Tanke, Bola v4 breakfast only).
const item = (o: Partial<EffectiveItem> & Pick<EffectiveItem, "menuItemId" | "vendorId" | "name" | "priceNgn">): EffectiveItem => ({
  dishId: "d",
  portion: null,
  mealSlots: ["lunch", "dinner"],
  priceState: "fresh",
  availableToday: true,
  groups: ["staple"],
  flags: [],
  avoidTags: [],
  agentTagged: false,
  ...o,
});

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function ctx(over: Partial<GateContext> = {}): GateContext {
  return {
    budgetNgn: 4000,
    mealSlots: ["breakfast", "lunch", "dinner"],
    homeCookSlots: ["dinner"],
    avoidTags: [],
    weekday: "Fri",
    nearVendors: new Map([
      ["v1", { open_days: weekdays, open_from: "07:00:00", open_to: "20:00:00" }],
      ["v4", { open_days: weekdays, open_from: "06:30:00", open_to: "11:30:00" }],
    ]),
    items: new Map(
      [
        item({ menuItemId: "m01", vendorId: "v1", name: "Jollof rice", priceNgn: 1000 }),
        item({ menuItemId: "m02", vendorId: "v1", name: "White rice and tomato stew", priceNgn: 900 }),
        item({ menuItemId: "m05", vendorId: "v1", name: "Grilled fish", priceNgn: 1500, avoidTags: ["fish"] }),
        item({ menuItemId: "m08", vendorId: "v1", name: "Vegetable salad", priceNgn: 500, priceState: "stale" }),
        item({ menuItemId: "m18", vendorId: "v4", name: "Bread and egg", priceNgn: 700, mealSlots: ["breakfast"], avoidTags: ["egg"] }),
        item({ menuItemId: "m21", vendorId: "v4", name: "Pap (ogi)", priceNgn: 300, mealSlots: ["breakfast"] }),
      ].map((i) => [i.menuItemId, i]),
    ),
    recipes: new Map([
      ["r01", { meal_slots: ["lunch", "dinner"], avoid_tags: [], est_cost_per_portion_ngn: 700 }],
      ["r03", { meal_slots: ["lunch", "dinner"], avoid_tags: ["fish"], est_cost_per_portion_ngn: 1100 }],
    ]),
    ...over,
  } as GateContext;
}

const goodPlan: DraftMeal[] = [
  { slot: "breakfast", source: "vendor", vendorId: "v4", menuItemIds: ["m21"] },
  { slot: "lunch", source: "vendor", vendorId: "v1", menuItemIds: ["m01", "m08"] },
  { slot: "dinner", source: "home", recipeId: "r01" },
];

describe("checkFacts", () => {
  it("passes a valid plan and totals database prices exactly", () => {
    const r = checkFacts(goodPlan, ctx());
    expect(r.problems).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.totalNgn).toBe(300 + 1000 + 500 + 700);
    // the stale salad gets the 10% cushion in the budget check only
    expect(r.checkedTotalNgn).toBe(300 + 1000 + 550 + 700);
    expect(r.withinBudget).toBe(true);
  });

  it("rejects an invented menu item", () => {
    const r = checkFacts([{ slot: "lunch", source: "vendor", vendorId: "v1", menuItemIds: ["m99"] }], ctx());
    expect(r.ok).toBe(false);
    expect(r.problems.join()).toMatch(/m99 does not exist/);
  });

  it("rejects a food the eater avoids", () => {
    const r = checkFacts([{ slot: "lunch", source: "vendor", vendorId: "v1", menuItemIds: ["m05"] }], ctx({ avoidTags: ["fish"] }));
    expect(r.problems.join()).toMatch(/fish, which the eater avoids/);
  });

  it("rejects a home recipe with an avoided food", () => {
    const r = checkFacts([{ slot: "dinner", source: "home", recipeId: "r03" }], ctx({ avoidTags: ["fish"] }));
    expect(r.ok).toBe(false);
  });

  it("rejects an item that is sold out today", () => {
    const c = ctx();
    c.items.set("m01", { ...c.items.get("m01")!, availableToday: false });
    const r = checkFacts([{ slot: "lunch", source: "vendor", vendorId: "v1", menuItemIds: ["m01"] }], c);
    expect(r.problems.join()).toMatch(/not available today/);
  });

  it("rejects a vendor that is not near (not in the near list)", () => {
    const r = checkFacts([{ slot: "lunch", source: "vendor", vendorId: "v6", menuItemIds: ["m30"] }], ctx());
    expect(r.problems.join()).toMatch(/not near/);
  });

  it("rejects an item from a different vendor than the meal says", () => {
    const r = checkFacts([{ slot: "breakfast", source: "vendor", vendorId: "v4", menuItemIds: ["m01"] }], ctx());
    expect(r.problems.join()).toMatch(/not sold by vendor v4/);
  });

  it("rejects a breakfast-only vendor at dinner, and an item not served for that meal", () => {
    const r = checkFacts([{ slot: "dinner", source: "vendor", vendorId: "v4", menuItemIds: ["m21"] }], ctx());
    expect(r.problems.join()).toMatch(/not open for dinner/);
    expect(r.problems.join()).toMatch(/not served for dinner/);
  });

  it("rejects a vendor on a day it is closed", () => {
    const r = checkFacts([{ slot: "lunch", source: "vendor", vendorId: "v1", menuItemIds: ["m01"] }], ctx({ weekday: "Sun" }));
    expect(r.problems.join()).toMatch(/not open/);
  });

  it("rejects home cooking for a meal the eater does not cook, or an eater who never cooks", () => {
    expect(checkFacts([{ slot: "lunch", source: "home", recipeId: "r01" }], ctx()).ok).toBe(false);
    expect(checkFacts([{ slot: "dinner", source: "home", recipeId: "r01" }], ctx({ homeCookSlots: [] })).ok).toBe(false);
  });

  it("rejects a meal slot the eater does not plan, and a duplicated slot", () => {
    const r = checkFacts(
      [
        { slot: "breakfast", source: "vendor", vendorId: "v4", menuItemIds: ["m21"] },
        { slot: "breakfast", source: "vendor", vendorId: "v4", menuItemIds: ["m21"] },
      ],
      ctx({ mealSlots: ["lunch", "dinner"] }),
    );
    expect(r.problems.join()).toMatch(/does not plan breakfast/);
    expect(r.problems.join()).toMatch(/appears twice/);
  });

  it("reports over budget with the exact amount, using the cushion for stale prices", () => {
    const r = checkFacts(goodPlan, ctx({ budgetNgn: 2500 }));
    expect(r.ok).toBe(true); // facts are fine
    expect(r.withinBudget).toBe(false);
    expect(r.overBudgetByNgn).toBe(2550 - 2500);
  });

  it("rejects an empty plan", () => {
    expect(checkFacts([], ctx()).ok).toBe(false);
  });
});

describe("openForSlot", () => {
  const v = { open_days: weekdays, open_from: "14:00:00", open_to: "22:00:00" };
  it("matches the opening hours against the meal window", () => {
    expect(openForSlot(v, "breakfast", "Mon")).toBe(false);
    expect(openForSlot(v, "lunch", "Mon")).toBe(true); // overlaps 14:00-16:00
    expect(openForSlot(v, "dinner", "Mon")).toBe(true);
    expect(openForSlot(v, "dinner", "Sun")).toBe(false);
  });
});
