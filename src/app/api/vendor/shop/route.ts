import { NextResponse } from "next/server";
import { z } from "zod";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";
import { shopOwner } from "@/lib/shop-guard";
import { imageUrl } from "@/lib/storage";
import type { ShopDetails, VendorType } from "@/lib/contract";

const Time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const Body = z
  .object({
    businessName: z.string().trim().min(2).max(80),
    vendorType: z.enum(["canteen", "street kitchen", "grill stand", "fruit stall", "other"]),
    openDays: z.array(z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])).min(1, "Choose at least one day."),
    openFrom: Time,
    openTo: Time,
    landmark: z.string().trim().max(120).nullable(),
    areaId: z.string().min(1).max(40),
  })
  .partial()
  .refine((b) => Object.keys(b).length > 0, { message: "Nothing to change." });

async function details(vendorId: string): Promise<ShopDetails> {
  const v = (
    must(await db().from("vendors").select("business_name, vendor_type, area_id, landmark_text, open_days, open_from, open_to, cover_image_path, areas(name)").eq("vendor_id", vendorId).limit(1)) as unknown as {
      business_name: string; vendor_type: string; area_id: string; landmark_text: string | null; cover_image_path: string | null; open_days: string[]; open_from: string | null; open_to: string | null; areas: { name: string } | null;
    }[]
  )[0];
  return {
    businessName: v.business_name, vendorType: v.vendor_type as VendorType, areaId: v.area_id, areaName: v.areas?.name ?? "", landmark: v.landmark_text, coverImageUrl: imageUrl(v.cover_image_path),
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
  if (b.vendorType !== undefined) update.vendor_type = b.vendorType;
  if (b.openDays !== undefined) update.open_days = [...new Set(b.openDays)];
  if (b.openFrom !== undefined) update.open_from = b.openFrom;
  if (b.openTo !== undefined) update.open_to = b.openTo;
  if (b.landmark !== undefined) {
    update.landmark_text = b.landmark || null;
    update.location_precision = b.landmark ? "landmark" : "area_only";
  }
  if (b.areaId !== undefined) {
    const area = must(await db().from("areas").select("area_id").eq("area_id", b.areaId).limit(1)) as unknown[];
    if (!area.length) return fail(400, "Unknown area.");
    update.area_id = b.areaId;
  }
  must(await db().from("vendors").update(update).eq("vendor_id", r.vendor.vendor_id));
  return NextResponse.json(await details(r.vendor.vendor_id));
});
