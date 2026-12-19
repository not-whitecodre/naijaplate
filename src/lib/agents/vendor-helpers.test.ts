import { describe, expect, it } from "vitest";
import { cleanDescription, cleanInsightLines, cleanMenuText } from "./vendor-helpers";
import type { InsightFacts } from "../contract";

describe("menu photo text", () => {
  it("keeps dish lines and drops bullets, fences and NO_MENU", () => {
    expect(cleanMenuText("```\n- Jollof rice 1000\n2. Amala + ewedu 1200\nPounded yam ?\n```")).toBe("Jollof rice 1000\nAmala + ewedu 1200\nPounded yam ?");
    expect(cleanMenuText("NO_MENU")).toBeNull();
    expect(cleanMenuText("   ")).toBeNull();
    expect(cleanMenuText(null)).toBeNull();
  });
});

describe("descriptions", () => {
  it("trims quotes and keeps within the limit at a sentence or word", () => {
    expect(cleanDescription('"Soft amala with ewedu and gbegiri."')).toBe("Soft amala with ewedu and gbegiri.");
    const long = "Rice cooked in tomato sauce with pepper. " + "Served hot with plantain and a piece of chicken for the lunch crowd and more words here";
    const out = cleanDescription(long, 80)!;
    expect(out.length).toBeLessThanOrEqual(81);
    expect(out.endsWith(".")).toBe(true);
    expect(cleanDescription("ok")).toBeNull();
  });
});

const facts: InsightFacts = { plansToday: 3, topDish: { name: "Jollof rice", eaters: 2 }, dishesTotal: 8, dishesNoPhoto: 8, oldPrices: 0, unpicked: ["Boiled egg"] };

describe("insight lines", () => {
  it("drops lines with numbers that are not in the facts, and price talk", () => {
    const out = cleanInsightLines(
      ["3 plans use your food today, and Jollof rice is in 2 of them.", "You could earn 40 more orders this week.", "Your price of ₦1000 is a bit high for the area.", "Add photos to your 8 dishes so people can see them."],
      facts,
    );
    expect(out).toEqual(["3 plans use your food today, and Jollof rice is in 2 of them.", "Add photos to your 8 dishes so people can see them."]);
  });
});
