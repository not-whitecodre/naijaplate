import { NextResponse } from "next/server";
import { z } from "zod";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";
import { shopOwner } from "@/lib/shop-guard";
import { imageUrl } from "@/lib/storage";
import { inIlorin, nearestArea } from "@/lib/geo";
import type { ShopDetails, VendorType } from "@/lib/contract";
import { VendorTypeOther } from "@/lib/vendor-type";

const Time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const Body = z
  .object({
    businessName: z.string().trim().min(2).max(80),
    vendorType: z.enum(["canteen", "street kitchen", "grill stand", "fruit stall", "other"]),
    vendorTypeOther: VendorTypeOther.nullable(),
    openDays: z.array(z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])).min(1, "Choose at least one day."),
    openFrom: Time,
    openTo: Time,
    landmark: z.string().trim().max(120).nullable(),
    areaId: z.string().min(1).max(40),
    directions: z.string().trim().max(200).nullable(),
    pin: z.object({ lat: z.number(), lng: z.number(), fromDevice: z.boolean().default(false) }).nullable(),
  })
  .partial()
  .refine((b) => Object.keys(b).length > 0, { message: "Nothing to change." });

async function details(vendorId: string): Promise<ShopDetails> {
  const v = (
    must(await db().from("vendors").select("business_name, vendor_type, vendor_type_other, area_id, landmark_text, directions, lat, lng, open_days, open_from, open_to, cover_image_path, areas(name)").eq("vendor_id", vendorId).limit(1)) as unknown as {
      business_name: string; vendor_type: string; vendor_type_other: string | null; area_id: string; landmark_text: string | null; directions: string | null; lat: number | null; lng: number | null; cover_image_path: string | null; open_days: string[]; open_from: string | null; open_to: string | null; areas: { name: string } | null;
    }[]
  )[0];
  return {
    businessName: v.business_name, vendorType: v.vendor_type as VendorType, vendorTypeOther: v.vendor_type === "other" ? v.vendor_type_other : null, areaId: v.area_id, areaName: v.areas?.name ?? "", landmark: v.landmark_text, directions: v.directions, lat: v.lat, lng: v.lng, coverImageUrl: imageUrl(v.cover_image_path),
    openDays: v.open_days, openFrom: v.open_from?.slice(0, 5) ?? null, openTo: v.open_to?.slice(0, 5) ?? null,
  };
}

export const GET = handle(async () => {
  const r = await shopOwner({ write: false });
  if (r.error) return r.error;
  return NextResponse.json(await details(r.vendor.vendor_id));
});

/** Change shop details. Eaters see them straight away on Around me and the market. */
export const PATCH = handle(async (req: Request) => {
  const r = await shopOwner({ write: true, needMenu: true });
  if (r.error) return r.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Check the details and try again.");
  const b = p.data;
  const cur = await details(r.vendor.vendor_id);
  const from = b.openFrom ?? cur.openFrom;
  const to = b.openTo ?? cur.openTo;
  if (from && to && from >= to) return fail(400, "Closing time must be after opening time.");
  const update: Record<string, unknown> = {};
  if (b.businessName !== undefined) update.business_name = b.businessName;
  if (b.vendorType !== undefined) {
    update.vendor_type = b.vendorType;
    if (b.vendorType !== "other") update.vendor_type_other = null;
  }
  if (b.vendorTypeOther !== undefined && (b.vendorType ?? cur.vendorType) === "other") update.vendor_type_other = b.vendorTypeOther;
  if (b.openDays !== undefined) update.open_days = [...new Set(b.openDays)];
  if (b.openFrom !== undefined) update.open_from = b.openFrom;
  if (b.openTo !== undefined) update.open_to = b.openTo;
  if (b.landmark !== undefined) {
    update.landmark_text = b.landmark || null;
    if (b.pin === undefined && cur.lat == null) update.location_precision = b.landmark ? "landmark" : "area_only";
  }
  if (b.directions !== undefined) update.directions = b.directions || null;
  if (b.pin !== undefined) {
    if (b.pin === null) {
      Object.assign(update, { lat: null, lng: null, location_precision: b.landmark ?? cur.landmark ? "landmark" : "area_only", location_source: "vendor_typed" });
    } else {
      if (!inIlorin(b.pin.lat, b.pin.lng)) return fail(400, "That spot is outside Ilorin. NaijaPlate only covers Ilorin for now.");
      const area = await nearestArea(b.pin.lat, b.pin.lng);
      if (area) update.area_id = area.areaId; // the pin decides the area
      Object.assign(update, { lat: b.pin.lat, lng: b.pin.lng, location_precision: "gps", location_source: b.pin.fromDevice ? "gps" : "vendor_typed" });
    }
  }
  if (b.areaId !== undefined && !(b.pin && update.area_id)) {
    const area = must(await db().from("areas").select("area_id").eq("area_id", b.areaId).limit(1)) as unknown[];
    if (!area.length) return fail(400, "Unknown area.");
    update.area_id = b.areaId;
  }
  must(await db().from("vendors").update(update).eq("vendor_id", r.vendor.vendor_id));
  return NextResponse.json(await details(r.vendor.vendor_id));
});
