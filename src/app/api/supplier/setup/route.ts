import { NextResponse } from "next/server";
import { z } from "zod";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";
import { sessionUserById } from "@/lib/session";
import { supplierOwner } from "@/lib/supplier-guard";
import { BusinessInput, ItemInput } from "@/lib/supplier-schema";

const Body = BusinessInput.extend({ items: z.array(ItemInput).min(1, "Add at least one item.").max(20, "Up to 20 items to start.") });

/** A new supplier finishes setup in one step: the business and its first price list. */
export const POST = handle(async (req: Request) => {
  const r = await supplierOwner({ write: true, allowMissing: true });
  if (r.error) return r.error;
  if (r.supplier?.intake_complete) return fail(409, "Your business is already set up.");
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Check the details and try again.");
  const b = p.data;
  const area = must(await db().from("areas").select("area_id").eq("area_id", b.areaId).limit(1)) as unknown[];
  if (!area.length) return fail(400, "Unknown area.");
  const row = { business_name: b.businessName, area_id: b.areaId, landmark_text: b.landmark || null, description: b.description || null, intake_complete: true };
  let supplierId = r.supplier?.supplier_id;
  if (supplierId) {
    must(await db().from("suppliers").update(row).eq("supplier_id", supplierId));
    must(await db().from("supplier_items").delete().eq("supplier_id", supplierId)); // a half-finished earlier try
  } else {
    const made = must(await db().from("suppliers").insert({ ...row, owner_user_id: r.user.userId }).select("supplier_id")) as { supplier_id: string }[];
    supplierId = made[0].supplier_id;
  }
  must(await db().from("supplier_items").insert(b.items.map((i) => ({ supplier_id: supplierId, name: i.name, unit: i.unit, price_ngn: i.priceNgn }))));
  return NextResponse.json(await sessionUserById(r.user.userId));
});
