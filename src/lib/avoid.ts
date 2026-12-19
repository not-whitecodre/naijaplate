// Foods a person avoids: labels, the words that give a food away in a dish name or ingredient list,
// and the rules for the free-text words. Pure code, shared by the browser and the server.

import { z } from "zod";
import { AVOID_TAGS, type AvoidTag } from "./contract";

export const AVOID_LABELS: Record<AvoidTag, string> = {
  fish: "Fish",
  shellfish: "Crayfish and shrimp",
  egg: "Egg",
  meat: "Meat (beef, goat, chicken)",
  pork: "Pork",
  milk: "Milk and dairy",
  groundnut: "Groundnut",
  beans: "Beans",
  wheat: "Wheat (bread, flour)",
};

/** Short label for chips and sentences. */
export const AVOID_SHORT: Record<AvoidTag, string> = {
  fish: "Fish",
  shellfish: "Crayfish and shrimp",
  egg: "Egg",
  meat: "Meat",
  pork: "Pork",
  milk: "Milk and dairy",
  groundnut: "Groundnut",
  beans: "Beans",
  wheat: "Wheat",
};

/** Words that show a food is in a dish. The gate looks for them in the dish name and the vendor's ingredient list. */
const KEYWORDS: Record<AvoidTag, string[]> = {
  fish: ["fish", "titus", "panla", "stockfish", "sardine", "mackerel", "catfish", "tilapia", "croaker", "salmon", "tuna", "eja"],
  shellfish: ["crayfish", "cray fish", "shrimp", "shrimps", "prawn", "prawns", "crab", "lobster", "periwinkle", "oyster", "ede"],
  egg: ["egg", "eggs", "omelette", "omelet"],
  meat: ["meat", "beef", "goat", "chicken", "turkey", "lamb", "mutton", "suya", "ponmo", "shaki", "tripe", "kpomo", "bushmeat", "sausage", "gizzard", "liver"],
  pork: ["pork", "bacon", "ham"],
  milk: ["milk", "nono", "yoghurt", "yogurt", "cheese", "dairy", "wara"],
  groundnut: ["groundnut", "groundnuts", "peanut", "peanuts", "kuli kuli", "kulikuli", "epa"],
  beans: ["beans", "bean", "moi moi", "moimoi", "akara", "kosai", "gbegiri", "cowpea", "ewa", "okpa"],
  wheat: ["wheat", "bread", "flour", "semo", "semovita", "noodles", "pasta", "spaghetti", "chin chin", "doughnut", "pancake", "pie", "biscuit", "cake"],
};

// Things that contain a keyword but are not the food.
const NOT_THE_FOOD = /garden eggs?|eggplants?|coconut milk|soy milk|almond milk|groundnut oil|palm kernel|bread ?fruit/g;

const escape = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordRe = (words: string[]) => new RegExp(`(?<![a-z])(?:${words.map(escape).join("|")})(?![a-z])`);
const TAG_RE = Object.fromEntries(AVOID_TAGS.map((t) => [t, wordRe(KEYWORDS[t])])) as Record<AvoidTag, RegExp>;

const clean = (text: string) => text.toLowerCase().replace(/[-_/]/g, " ").replace(NOT_THE_FOOD, " ");

/** Which of the avoided foods show up in a dish's name or ingredients (words only, the tags are checked elsewhere). */
export function tagsMentioned(text: string, avoid: Iterable<AvoidTag>): AvoidTag[] {
  const t = clean(text);
  return [...avoid].filter((tag) => TAG_RE[tag].test(t));
}

/** Which of a person's own words show up in a dish's name or ingredients. */
export function wordsMentioned(text: string, words: string[]): string[] {
  const t = clean(text);
  return words.filter((w) => wordRe([clean(w).trim()]).test(t));
}

/** One of the person's own words: short, letters only, so it can never carry a sentence into a prompt. */
export const AvoidWord = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z][a-z' -]{1,29}$/, "Use short words, like okra or pork rind.");

export const AvoidOtherSchema = z
  .array(AvoidWord)
  .max(8, "Up to 8 extra foods.")
  .transform((list) => [...new Set(list)]);
