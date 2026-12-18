import { describe, expect, it } from "vitest";
import { attachListing } from "./menu-schema";
import type { IntakeItem } from "./contract";

const item = (displayName: string): IntakeItem => ({
  displayName, priceNgn: 1, portion: null, dishId: null, kind: "main", groups: [], flags: [], avoidTags: [], possibleAvoidTags: [], mealSlots: ["lunch"],
});

describe("attachListing", () => {
  it("keeps the vendor's own price, description and ingredients by name", () => {
    const out = attachListing([item("Jollof rice"), item("Dodo")], [
      { name: "dodo", priceNgn: 400, description: "Fried ripe plantain", ingredients: ["plantain", "palm oil"] },
      { name: "Jollof Rice", priceNgn: 1000, portion: "1 plate", ingredients: ["rice", "tomato"] },
    ]);
    expect(out[0]).toMatchObject({ priceNgn: 1000, portion: "1 plate", ingredients: ["rice", "tomato"] });
    expect(out[1]).toMatchObject({ priceNgn: 400, description: "Fried ripe plantain" });
  });
  it("falls back to order when counts match and names differ", () => {
    const out = attachListing([item("Party jollof")], [{ name: "Jollof", priceNgn: 900 }]);
    expect(out[0].priceNgn).toBe(900);
  });
});
