import { NextResponse } from "next/server";
import { handle } from "@/lib/http";
import { shopOwner } from "@/lib/shop-guard";
import { insightFacts } from "@/lib/data/insights";
import { insightLines } from "@/lib/agents/vendor-helpers";
import { getModelClient, ModelOfflineError, ModelShapeError } from "@/lib/model";
import { modelBudgetSpent, tooManyRecentCalls } from "@/lib/throttle";
import type { VendorInsights } from "@/lib/contract";

// A soft per-instance cache so opening Overview twice does not call the model twice (same facts, 30 minutes).
const cache = new Map<string, { at: number; lines: string[] }>();
const TTL = 30 * 60_000;

/** The vendor's day at a glance: real counts (always) and a short plain-words summary written from them (when the model is up). */
export const GET = handle(async () => {
  const r = await shopOwner({ write: false });
  if (r.error) return r.error;
  const facts = await insightFacts(r.vendor.vendor_id);
  const key = `${r.vendor.vendor_id}:${JSON.stringify(facts)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return NextResponse.json({ facts, lines: hit.lines, status: "ok" } satisfies VendorInsights);
  // No model call for an empty shop, over the app-wide cap, or after many calls: just the facts.
  if (facts.dishesTotal === 0 || tooManyRecentCalls(`insights:${r.user.userId}`, 12, 10) || (await modelBudgetSpent())) {
    return NextResponse.json({ facts, lines: [], status: "offline" } satisfies VendorInsights);
  }
  try {
    const lines = await insightLines(getModelClient(), facts);
    if (!lines.length) return NextResponse.json({ facts, lines: [], status: "offline" } satisfies VendorInsights);
    cache.set(key, { at: Date.now(), lines });
    return NextResponse.json({ facts, lines, status: "ok" } satisfies VendorInsights);
  } catch (e) {
    if (e instanceof ModelOfflineError || e instanceof ModelShapeError) {
      console.error("[insights]", (e as Error).message);
      return NextResponse.json({ facts, lines: [], status: "offline" } satisfies VendorInsights);
    }
    throw e;
  }
});
