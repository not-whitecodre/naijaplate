import { typeLabel } from "@/lib/vendor-type";
import { NextResponse } from "next/server";
import { fail, handle } from "@/lib/http";
import { coverUrl, effectiveItems, isSampleVendor, vendorById } from "@/lib/data/nearby";
import { isOpenAt } from "@/lib/time";
import type { VendorDetail } from "@/lib/contract";

// Public vendor page data (sample business info; no eater data here).
export const GET = handle(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const v = await vendorById(id);
  if (!v || !v.intake_complete) return fail(404, "Vendor not found.");
  const items = await effectiveItems({ vendorIds: [id] });
  const detail: VendorDetail = {
    vendorId: v.vendor_id,
    businessName: v.business_name,
    vendorType: typeLabel(v.vendor_type, v.vendor_type_other),
    areaName: v.areas?.name ?? "",
    landmark: v.landmark_text,
    distanceLabel: "",
    walkMinutes: null,
    openNow: isOpenAt(v),
    isSample: isSampleVendor(v),
    coverImageUrl: coverUrl(v),
    lat: v.lat,
    lng: v.lng,
    directions: v.directions,
    openFrom: v.open_from?.slice(0, 5) ?? null,
    openTo: v.open_to?.slice(0, 5) ?? null,
    menu: items.map((i) => ({
      imageUrl: i.imageUrl, menuItemId: i.menuItemId, name: i.name, priceNgn: i.priceNgn, availableToday: i.availableToday,
      groups: i.groups, portion: i.portion, mealSlots: i.mealSlots, agentTagged: i.agentTagged,
      description: i.description ?? null, ingredients: i.ingredients ?? [],
    })),
  };
  return NextResponse.json(detail);
});
