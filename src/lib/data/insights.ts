import "server-only";
import { effectiveItems } from "./nearby";
import { itemsInTodaysPlans } from "./nudges";
import type { InsightFacts } from "../contract";

/** Real counts about one vendor's day. The agent's sentences are built from these and nothing else. */
export async function insightFacts(vendorId: string): Promise<InsightFacts> {
  const [items, demanded] = await Promise.all([effectiveItems({ vendorIds: [vendorId] }), itemsInTodaysPlans(vendorId)]);
  const eaters = new Set([...demanded.values()].flat());
  let top: { name: string; eaters: number } | null = null;
  for (const i of items) {
    const n = demanded.get(i.menuItemId)?.length ?? 0;
    if (n > 0 && (!top || n > top.eaters)) top = { name: i.name, eaters: n };
  }
  const unpicked = eaters.size > 0 ? items.filter((i) => i.availableToday && !demanded.has(i.menuItemId)).slice(0, 3).map((i) => i.name) : [];
  return {
    plansToday: eaters.size,
    topDish: top,
    dishesTotal: items.length,
    dishesNoPhoto: items.filter((i) => !i.imageUrl).length,
    oldPrices: items.filter((i) => i.priceState === "stale").length,
    unpicked,
  };
}
