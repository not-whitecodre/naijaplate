import { typeLabel } from "@/lib/vendor-type";
import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { handle } from "@/lib/http";
import { coverUrl, effectiveItems, isSampleVendor, type VendorRow } from "@/lib/data/nearby";
import { isOpenAt } from "@/lib/time";
import type { MarketVendor } from "@/lib/contract";

// Public: browse vendors and menus without signing in. Business information only, nothing about eaters.
export const GET = handle(async (req: Request) => {
  const areaId = new URL(req.url).searchParams.get("areaId");
  let q = db()
    .from("vendors")
    .select("vendor_id, business_name, area_id, landmark_text, location_precision, vendor_type, vendor_type_other, open_days, open_from, open_to, intake_complete, cover_image_path, areas(name), users!owner_user_id(is_demo)")
    .eq("intake_complete", true)
    .not("area_id", "is", null);
  if (areaId) q = q.eq("area_id", areaId);
  const vendors = must(await q.order("business_name").limit(100)) as unknown as VendorRow[];
  const items = await effectiveItems({ vendorIds: vendors.map((v) => v.vendor_id) });
  const out: MarketVendor[] = vendors.map((v) => {
    const mine = items.filter((i) => i.vendorId === v.vendor_id);
    return {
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
      openFrom: v.open_from?.slice(0, 5) ?? null,
      openTo: v.open_to?.slice(0, 5) ?? null,
      dishCount: mine.length,
      availableCount: mine.filter((i) => i.availableToday).length,
      dishes: [...mine]
        .sort((a, b) => Number(b.availableToday) - Number(a.availableToday))
        .slice(0, 4)
        .map((i) => ({ imageUrl: i.imageUrl, menuItemId: i.menuItemId, name: i.name, priceNgn: i.priceNgn, availableToday: i.availableToday, groups: i.groups })),
    };
  });
  // Open vendors first, then the rest, each by name.
  out.sort((a, b) => Number(b.openNow) - Number(a.openNow) || a.businessName.localeCompare(b.businessName));
  return NextResponse.json(out);
});
