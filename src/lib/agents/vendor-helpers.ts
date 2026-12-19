import type { ChatMessage, ModelClient } from "../model/types";
import { ModelShapeError } from "../model/types";
import type { InsightFacts } from "../contract";

// Three small helpers for vendors. Each suggests; the vendor confirms. None of them saves anything by itself.

const MENU_PHOTO_SYSTEM = `You read photos of food menus for NaijaPlate, an app for food vendors in Ilorin, Nigeria.
Reply with the menu as plain lines, one dish per line, in this form: Dish name price
- Write the price as digits in naira, for example: Jollof rice 1000. Keep a size or portion after the price if the menu shows one, for example: Moi moi 200 per wrap.
- Copy the dish names as written; only fix obvious spelling. Pidgin and local names stay as they are.
- If a price cannot be read, write the dish and put ? as the price, for example: Pounded yam ?
- Never invent a dish or a price. Ignore phone numbers, addresses, slogans and decoration.
- If the photo does not show a menu or a price list, reply with exactly: NO_MENU
Reply with the lines only, nothing else.`;

/** Turn a model reply from the menu photo into clean lines, or null when there was no menu. */
export function cleanMenuText(raw: string | null): string | null {
  if (!raw) return null;
  const text = raw.replace(/^```[a-z]*\s*|\s*```$/gi, "").trim();
  if (!text || /NO_MENU/i.test(text)) return null;
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/^[\s*•\-–\d.)]+(?=[A-Za-z])/, "").trim())
    .filter((l) => l.length >= 3 && /[A-Za-z]/.test(l))
    .slice(0, 30);
  if (!lines.length) return null;
  return lines.join("\n").slice(0, 2000);
}

export async function readMenuPhoto(client: ModelClient, dataUrl: string): Promise<{ text: string | null; model: string }> {
  const messages: ChatMessage[] = [
    { role: "system", content: MENU_PHOTO_SYSTEM },
    { role: "user", content: "Here is the photo of my menu.", images: [dataUrl] },
  ];
  const res = await client.chat({ messages, temperature: 0.1, maxTokens: 900 });
  return { text: cleanMenuText(res.content), model: res.model };
}

const DESCRIBE_SYSTEM = `You write short menu descriptions for a food vendor in Ilorin, Nigeria.
Write one or two plain sentences, 140 characters at most, in simple English.
Use ONLY the dish name, the ingredients and the portion you are given. Never add ingredients, health claims, "best" or "delicious"-style praise, prices or places. No emoji, no quotes.
Reply with the description only.`;

/** Keep it short, plain and inside the limit. */
export function cleanDescription(raw: string | null, max = 140): string | null {
  if (!raw) return null;
  let t = raw.replace(/^["'“”‘’\s]+|["'“”‘’\s]+$/g, "").replace(/\s+/g, " ").trim();
  if (t.length < 8) return null;
  if (t.length > max) {
    const cut = t.slice(0, max);
    const sentence = cut.lastIndexOf(". ");
    t = sentence > 40 ? cut.slice(0, sentence + 1) : cut.replace(/\s+\S*$/, "").replace(/[,;:\s]+$/, "") + ".";
  }
  return t;
}

export async function describeDish(client: ModelClient, dish: { name: string; ingredients?: string[]; portion?: string | null }): Promise<string | null> {
  const bits = [`Dish: ${dish.name}`];
  if (dish.ingredients?.length) bits.push(`Ingredients: ${dish.ingredients.join(", ")}`);
  if (dish.portion) bits.push(`Portion: ${dish.portion}`);
  const res = await client.chat({ messages: [{ role: "system", content: DESCRIBE_SYSTEM }, { role: "user", content: bits.join("\n") }], temperature: 0.4, maxTokens: 120 });
  return cleanDescription(res.content);
}

const INSIGHT_SYSTEM = `You are the NaijaPlate helper for one food vendor. You are given facts about their day as JSON.
Write 2 or 3 short, friendly sentences in simple English that help them.
- Use ONLY the facts given. Never invent a number, a dish or a customer.
- Never say a price is too high or too low, never compare with other vendors, never promise more sales.
- Suggest at most two concrete actions, taken from the facts: add photos to dishes without one, confirm old prices, look at dishes that are in no plan today.
- If plansToday is 0, say so kindly and focus on photos and descriptions.
Reply as JSON: {"lines": ["...", "..."]}`;

export function insightsPrompt(f: InsightFacts): string {
  return JSON.stringify(f);
}

/** Keep the lines short and drop anything with a number the facts do not contain. */
export function cleanInsightLines(lines: string[], f: InsightFacts): string[] {
  const allowed = new Set<string>();
  const add = (n: number | null | undefined) => n != null && allowed.add(String(n));
  add(f.plansToday);
  add(f.topDish?.eaters);
  add(f.dishesTotal);
  add(f.dishesNoPhoto);
  add(f.oldPrices);
  add(f.unpicked.length);
  return lines
    .map((l) => l.trim())
    .filter((l) => l.length >= 10 && l.length <= 220)
    .filter((l) => (l.match(/\d+/g) ?? []).every((n) => allowed.has(n))) // only numbers that are in the facts
    .filter((l) => !/₦|naira/i.test(l)) // no price talk
    .slice(0, 3);
}

export function parseInsightJson(text: string | null): string[] {
  if (!text) throw new ModelShapeError("empty");
  try {
    const v = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
    if (v && Array.isArray(v.lines) && v.lines.every((x: unknown) => typeof x === "string")) return v.lines as string[];
  } catch {}
  throw new ModelShapeError("insights not in shape");
}

export async function insightLines(client: ModelClient, f: InsightFacts): Promise<string[]> {
  const res = await client.chat({ messages: [{ role: "system", content: INSIGHT_SYSTEM }, { role: "user", content: insightsPrompt(f) }], json: true, temperature: 0.4, maxTokens: 350 });
  return cleanInsightLines(parseInsightJson(res.content), f);
}
