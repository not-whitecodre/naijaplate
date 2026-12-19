import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { handle } from "@/lib/http";
import { suppliersFor } from "@/lib/data/suppliers";
import { readyVendor } from "@/lib/supplier-guard";

/** Suppliers for a vendor, nearest first. ?q= matches a business name or an item name. */
export const GET = handle(async (req: Request) => {
  const r = await readyVendor({ write: false });
  if (r.error) return r.error;
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 60);
  const v = must(await db().from("vendors").select("area_id").eq("vendor_id", r.vendorId).limit(1)) as { area_id: string | null }[];
  return NextResponse.json(await suppliersFor(v[0]?.area_id ?? null, q));
});
