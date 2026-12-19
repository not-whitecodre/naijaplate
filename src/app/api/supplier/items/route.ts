import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";
import { itemOf } from "@/lib/data/suppliers";
import { supplierOwner } from "@/lib/supplier-guard";
import { ItemInput } from "@/lib/supplier-schema";

export const POST = handle(async (req: Request) => {
  const r = await supplierOwner({ write: true, needReady: true });
  if (r.error) return r.error;
  const p = ItemInput.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Check the item and try again.");
  if (r.supplier!.supplier_items.length >= 60) return fail(409, "That is the most items we can keep for now (60).");
  const rows = must(
    await db().from("supplier_items").insert({ supplier_id: r.supplier!.supplier_id, name: p.data.name, unit: p.data.unit, price_ngn: p.data.priceNgn }).select("item_id, name, unit, price_ngn, in_stock, updated_at"),
  ) as Parameters<typeof itemOf>[0][];
  return NextResponse.json(itemOf(rows[0]), { status: 201 });
});
