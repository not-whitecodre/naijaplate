import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";
import { supplierProfile } from "@/lib/data/suppliers";
import { supplierOwner } from "@/lib/supplier-guard";
import { BusinessInput } from "@/lib/supplier-schema";

const Body = BusinessInput.partial().refine((b) => Object.keys(b).length > 0, { message: "Nothing to change." });

export const PATCH = handle(async (req: Request) => {
  const r = await supplierOwner({ write: true, needReady: true });
  if (r.error) return r.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Check the details and try again.");
  const b = p.data;
  const update: Record<string, unknown> = {};
  if (b.businessName !== undefined) update.business_name = b.businessName;
  if (b.landmark !== undefined) update.landmark_text = b.landmark || null;
  if (b.description !== undefined) update.description = b.description || null;
  if (b.areaId !== undefined) {
    const area = must(await db().from("areas").select("area_id").eq("area_id", b.areaId).limit(1)) as unknown[];
    if (!area.length) return fail(400, "Unknown area.");
    update.area_id = b.areaId;
  }
  must(await db().from("suppliers").update(update).eq("supplier_id", r.supplier!.supplier_id));
  return NextResponse.json(await supplierProfile(r.supplier!.supplier_id));
});
