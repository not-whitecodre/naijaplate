import { describe, expect, it } from "vitest";
import { BusinessInput, ItemInput } from "./supplier-schema";

describe("supplier input", () => {
  it("accepts a normal price-list item", () => {
    expect(ItemInput.safeParse({ name: "Local rice", unit: "50 kg bag", priceNgn: 78000 }).success).toBe(true);
  });
  it("refuses a missing price, a decimal price and an empty unit, in plain words", () => {
    expect(ItemInput.safeParse({ name: "Rice", unit: "bag" }).error?.issues[0].message).toMatch(/price in naira/i);
    expect(ItemInput.safeParse({ name: "Rice", unit: "bag", priceNgn: 10.5 }).success).toBe(false);
    expect(ItemInput.safeParse({ name: "Rice", unit: " ", priceNgn: 100 }).error?.issues[0].message).toMatch(/sold/i);
  });
  it("keeps the description short", () => {
    expect(BusinessInput.safeParse({ businessName: "Mama Risi", areaId: "tanke", description: "x".repeat(141) }).success).toBe(false);
    expect(BusinessInput.safeParse({ businessName: "Mama Risi", areaId: "tanke", description: "Rice and beans." }).success).toBe(true);
  });
});
