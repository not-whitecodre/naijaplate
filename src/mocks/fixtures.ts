/*
  Typed fixtures so screens can be built before the API is live.
  Names, areas and prices follow the sample data plan (all fictional).

  Agent text: the frontend never writes nutrition text. Every string the
  agent would write is a clearly marked placeholder (AGENT_PLACEHOLDER),
  never a made-up reason.
*/

import type {
  AroundMeVendor,
  ChatReply,
  DemoUser,
  IntakeReadBack,
  MealPlan,
  PlanResponse,
  VendorNudge,
} from "@/lib/contract";

const agent = (what: string) => `[Placeholder for the agent's words: ${what}]`;
export const AGENT_PLACEHOLDER = agent;

export const demoUsers: DemoUser[] = [
  {
    userId: "u1",
    role: "eater",
    displayName: "Demo Tunde",
    blurb: "₦4,000 a day, Tanke, cooks dinner sometimes",
  },
  {
    userId: "u4",
    role: "eater",
    displayName: "Demo Ibrahim",
    blurb: "₦1,500 a day, Tanke, breakfast and dinner, never cooks",
  },
  {
    userId: "v1-owner",
    role: "vendor",
    displayName: "Mama Tola's Kitchen",
    blurb: "Canteen in Tanke, next to a bank near the junction",
  },
];

export const tundePlan: MealPlan = {
  planId: "plan-demo-1",
  planDate: "2026-12-18",
  budgetNgn: 4000,
  totalCostNgn: 3600,
  meals: [
    {
      slot: "breakfast",
      source: "vendor",
      vendorId: "v7",
      vendorName: "Sade's Pap and Akara Stop",
      recipeId: null,
      items: [
        { name: "Pap (ogi)", priceNgn: 250, groups: ["staple"], portion: null, availableNow: true },
        { name: "Akara or kosai", priceNgn: 450, groups: ["legume"], portion: null, availableNow: true },
        { name: "Banana", priceNgn: 300, groups: ["fruit"], portion: null, availableNow: true },
      ],
      costNgn: 1000,
      reason: agent("why this breakfast"),
      changeNote: null,
      confirmWithVendor: false,
    },
    {
      slot: "lunch",
      source: "vendor",
      vendorId: "v1",
      vendorName: "Mama Tola's Kitchen",
      recipeId: null,
      items: [
        { name: "White rice and tomato stew", priceNgn: 900, groups: ["staple"], portion: null, availableNow: true },
        { name: "Boiled egg", priceNgn: 200, groups: ["animal_protein"], portion: null, availableNow: true },
        { name: "Vegetable salad", priceNgn: 500, groups: ["vegetable"], portion: null, availableNow: true },
      ],
      costNgn: 1600,
      reason: agent("why this swap keeps lunch balanced"),
      changeNote: "Jollof rice sold out, swapped to White rice and tomato stew",
      confirmWithVendor: true,
    },
    {
      slot: "dinner",
      source: "home",
      vendorId: null,
      vendorName: null,
      recipeId: "r02",
      items: [{ name: "Yam with egg and vegetable sauce", priceNgn: 1000, groups: ["staple", "animal_protein", "vegetable"], portion: null, availableNow: true }],
      costNgn: 1000,
      reason: agent("why cook this at home tonight"),
      changeNote: null,
      confirmWithVendor: false,
    },
  ],
  groupsCovered: ["staple", "animal_protein", "legume", "vegetable", "fruit"],
  balanceReport: agent("how balanced the day is"),
  summary: agent("one-line summary of the day"),
  missing: null,
  stretchSuggestion: null,
  generatedBy: "fixture",
  createdAt: "2026-12-18T08:00:00+01:00",
};

export const ibrahimPlan: MealPlan = {
  ...tundePlan,
  planId: "plan-demo-2",
  budgetNgn: 1500,
  totalCostNgn: 1000,
  meals: [tundePlan.meals[0]],
  groupsCovered: ["staple", "legume", "fruit"],
  missing: agent("what the day honestly lacks"),
  stretchSuggestion: agent("what a little more money would add"),
};

export const planResponses = {
  ok: { status: "ok", plan: tundePlan },
  honestLimit: { status: "ok", plan: ibrahimPlan },
  offline: { status: "offline", message: "No model is reachable right now.", lastPlan: null },
  noProfile: { status: "no_profile" },
} satisfies Record<string, PlanResponse>;

export const aroundMe: AroundMeVendor[] = [
  {
    vendorId: "v1",
    businessName: "Mama Tola's Kitchen",
    vendorType: "canteen",
    areaName: "Tanke",
    landmark: "Next to a bank near the junction",
    distanceLabel: "Same area",
    walkMinutes: null,
    openNow: true,
    dishes: [
      { menuItemId: "m01", name: "Jollof rice", priceNgn: 1000, availableToday: false, groups: ["staple"] },
      { menuItemId: "m02", name: "White rice and tomato stew", priceNgn: 900, availableToday: true, groups: ["staple"] },
      { menuItemId: "m07", name: "Boiled egg", priceNgn: 200, availableToday: true, groups: ["animal_protein"] },
    ],
  },
  {
    vendorId: "v7",
    businessName: "Sade's Pap and Akara Stop",
    vendorType: "street kitchen",
    areaName: "Tanke",
    landmark: null,
    distanceLabel: "Same area",
    walkMinutes: null,
    openNow: false,
    dishes: [
      { menuItemId: "m35", name: "Pap (ogi)", priceNgn: 250, availableToday: true, groups: ["staple"] },
      { menuItemId: "m36", name: "Akara or kosai", priceNgn: 450, availableToday: true, groups: ["legume"] },
    ],
  },
  {
    vendorId: "v3",
    businessName: "Alhaji's Grill Corner",
    vendorType: "grill stand",
    areaName: "Sango",
    landmark: "Opposite a filling station",
    distanceLabel: "About 15 min walk (approximate)",
    walkMinutes: 15,
    openNow: true,
    dishes: [
      { menuItemId: "m20", name: "Beef suya", priceNgn: 800, availableToday: true, groups: ["animal_protein"] },
    ],
  },
];

export const nudges: VendorNudge[] = [
  {
    nudgeId: "n1",
    kind: "still_available",
    question: "Is the jollof rice still available today?",
    options: ["Yes", "No"],
    menuItemId: "m01",
  },
  {
    nudgeId: "n2",
    kind: "prices_still_correct",
    question: "Your prices are 8 days old. Are they still correct?",
    options: ["Yes", "No"],
    menuItemId: null,
  },
];

export const intakeReadBack: IntakeReadBack = {
  status: "ok",
  sayBack: agent("the menu read back in plain words"),
  items: [
    { displayName: "Jollof rice", priceNgn: 1000, portion: "1 plate", dishId: "d01", kind: "main", groups: ["staple"], flags: ["oily"], avoidTags: [], possibleAvoidTags: [], mealSlots: ["lunch", "dinner"] },
    { displayName: "Stewed beans", priceNgn: 700, portion: "1 plate", dishId: "d03", kind: "main", groups: ["legume"], flags: ["oily"], avoidTags: [], possibleAvoidTags: [], mealSlots: ["lunch", "dinner"] },
    { displayName: "Fried plantain (dodo)", priceNgn: 400, portion: null, dishId: "d13", kind: "side", groups: ["staple"], flags: ["fried"], avoidTags: [], possibleAvoidTags: [], mealSlots: ["lunch", "dinner"] },
    { displayName: "Moi moi", priceNgn: 500, portion: "1 wrap", dishId: "d09", kind: "main", groups: ["legume"], flags: [], avoidTags: [], possibleAvoidTags: ["egg", "fish"], mealSlots: ["breakfast", "lunch"] },
  ],
  questions: [
    { itemIndex: 3, tag: "egg", question: "Does the moi moi have egg in it?" },
    { itemIndex: 3, tag: "fish", question: "Does the moi moi have fish in it?" },
  ],
  unclear: ["that thing wey dey sweet"],
};

export async function mockChat(): Promise<ChatReply> {
  await new Promise((r) => setTimeout(r, 900));
  return { status: "ok", reply: agent("the answer to your question"), plan: null };
}
