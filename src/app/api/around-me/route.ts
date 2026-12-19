import { typeLabel } from "@/lib/vendor-type";
import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import { coverUrl, distanceLabel, effectiveItems, isSampleVendor, vendorsNear } from "@/lib/data/nearby";
import type { AroundMeVendor } from "@/lib/contract";

export const GET = handle(async () => {
  const user = await getSessionUser();
  if (!user) return fail(401, "Choose an account first.");
  if (user.role !== "eater") return fail(403, "Around me is for eaters.");
  const prof = must(
    await db().from("eater_profiles").select("area_id").eq("user_id", user.userId).limit(1),
  ) as { area_id: string }[];
  if (!prof[0]) return fail(404, "No eater profile yet.");

  const near = await vendorsNear(prof[0].area_id);
  const items = await effectiveItems({ vendorIds: near.map((n) => n.vendor.vendor_id) });
  const result: AroundMeVendor[] = near.map(({ vendor: v, walkMinutes, openNow }) => ({
    vendorId: v.vendor_id,
    businessName: v.business_name,
    vendorType: typeLabel(v.vendor_type, v.vendor_type_other),
    areaName: v.areas?.name ?? "",
    landmark: v.landmark_text,
    distanceLabel: distanceLabel(walkMinutes),
    walkMinutes,
    openNow,
    isSample: isSampleVendor(v),
    coverImageUrl: coverUrl(v),
    dishes: items
      .filter((i) => i.vendorId === v.vendor_id)
      .sort((a, b) => Number(b.availableToday) - Number(a.availableToday))
      .slice(0, 4)
      .map((i) => ({ imageUrl: i.imageUrl, menuItemId: i.menuItemId, name: i.name, priceNgn: i.priceNgn, availableToday: i.availableToday, groups: i.groups })),
  }));
  return NextResponse.json(result);
});
