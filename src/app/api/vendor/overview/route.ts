import { NextResponse } from "next/server";
import { handle } from "@/lib/http";
import { shopOwner } from "@/lib/shop-guard";
import { effectiveItems } from "@/lib/data/nearby";
import { itemsInTodaysPlans, todaysNudges } from "@/lib/data/nudges";
import type { VendorOverview } from "@/lib/contract";

export const GET = handle(async () => {
  const r = await shopOwner({ write: false });
  if (r.error) return r.error;
  const id = r.vendor.vendor_id;
  const items = await effectiveItems({ vendorIds: [id] });
  const [nudges, demanded] = await Promise.all([r.vendor.intake_complete ? todaysNudges(id) : Promise.resolve([]), itemsInTodaysPlans(id)]);
  const eaters = new Set([...demanded.values()].flat());
  const out: VendorOverview = {
    dishesAvailable: items.filter((i) => i.availableToday).length,
    dishesSoldOut: items.filter((i) => !i.availableToday).length,
    openQuestions: nudges.length,
    plansUsingMyDishesToday: eaters.size,
  };
  return NextResponse.json(out);
});
