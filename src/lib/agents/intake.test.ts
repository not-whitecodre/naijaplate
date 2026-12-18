import { describe, expect, it } from "vitest";
import { fakeClient } from "../model/fake";
import { readMenu, type CatalogueDish } from "./intake";

const cat: CatalogueDish[] = [
  { dish_id: "d01", name: "Jollof rice", kind: "main", groups: ["staple"], flags: ["oily"], avoid_tags: [], possible_avoid_tags: [] },
  { dish_id: "d15", name: "Boiled egg", kind: "side", groups: ["animal_protein"], flags: [], avoid_tags: ["egg"], possible_avoid_tags: [] },
];
const reply = (v: unknown) => fakeClient([{ content: JSON.stringify(v) }]);

describe("readMenu", () => {
  it("copies catalogue tags for a matched dish, whatever the model said", async () => {
    const r = await readMenu(
      reply({ sayBack: "ok", items: [{ displayName: "Jollof rice", priceNgn: 1000, dishId: "d01", kind: "drink", groups: ["fruit"], flags: [], avoidTags: ["fish"], possibleAvoidTags: [], mealSlots: ["lunch"] }] }),
      "jolof 1k", cat,
    );
    expect(r.items[0]).toMatchObject({ dishId: "d01", kind: "main", groups: ["staple"], flags: ["oily"], avoidTags: [] });
  });

  it("drops an invented catalogue id and keeps the dish as new", async () => {
    const r = await readMenu(
      reply({ sayBack: "ok", items: [{ displayName: "Ofada rice", priceNgn: 1500, dishId: "d99", kind: "main", groups: ["staple"], flags: ["oily"], mealSlots: ["lunch"] }] }),
      "ofada 1500", cat,
    );
    expect(r.items[0].dishId).toBeNull();
  });

  it("asks a question for every possible avoid tag, and drops questions about tags that are not possible", async () => {
    const r = await readMenu(
      reply({
        sayBack: "ok",
        items: [{ displayName: "Egusi soup", priceNgn: 800, dishId: null, kind: "main", groups: ["vegetable"], flags: ["oily"], possibleAvoidTags: ["fish", "meat"], mealSlots: ["lunch"] }],
        questions: [{ itemIndex: 0, tag: "fish", question: "Does the egusi soup have fish in it?" }, { itemIndex: 3, tag: "egg", question: "bad" }],
      }),
      "egusi 800", cat,
    );
    expect(r.questions.map((q) => `${q.itemIndex}:${q.tag}`)).toEqual(["0:fish", "0:meat"]);
  });

  it("reads prices written as text into numbers", async () => {
    const r = await readMenu(
      reply({ sayBack: "ok", items: [{ displayName: "Boiled egg", priceNgn: "200", dishId: "d15", kind: "side", mealSlots: ["breakfast"] }] }),
      "egg 200", cat,
    );
    expect(r.items[0].priceNgn).toBe(200);
    expect(r.items[0].avoidTags).toEqual(["egg"]);
  });
});
