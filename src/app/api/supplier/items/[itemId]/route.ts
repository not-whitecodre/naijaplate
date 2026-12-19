import { NextResponse } from "next/server";
import { z } from "zod";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";
import { itemOf } from "@/lib/data/suppliers";
import { supplierOwner } from "@/lib/supplier-guard";
import { ItemInput } from "@/lib/supplier-schema";

const Body = ItemInput.partial().extend({ inStock: z.boolean().optional() }).refine((b) => Object.keys(b).length > 0, { message: "Nothing to change." });

export const PATCH = handle(async (req: Request, ctx: { params: Promise<{ itemId: string }> }) => {
  const r = await supplierOwner({ write: true, needReady: true });
  if (r.error) return r.error;
  const { itemId } = await ctx.params;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Check the item and try again.");
  const b = p.data;
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (b.name !== undefined) update.name = b.name;
  if (b.unit !== undefined) update.unit = b.unit;
  if (b.priceNgn !== undefined) update.price_ngn = b.priceNgn;
  if (b.inStock !== undefined) update.in_stock = b.inStock;
  const rows = must(
    await db().from("supplier_items").update(update).eq("item_id", itemId).eq("supplier_id", r.supplier!.supplier_id).select("item_id, name, unit, price_ngn, in_stock, updated_at"),
  ) as Parameters<typeof itemOf>[0][];
  if (!rows[0]) return fail(404, "That item is not on your list.");
  return NextResponse.json(itemOf(rows[0]));
});

export const DELETE = handle(async (_req: Request, ctx: { params: Promise<{ itemId: string }> }) => {
  const r = await supplierOwner({ write: true, needReady: true });
  if (r.error) return r.error;
  const { itemId } = await ctx.params;
  const rows = must(await db().from("supplier_items").delete().eq("item_id", itemId).eq("supplier_id", r.supplier!.supplier_id).select("item_id")) as unknown[];
  if (!rows.length) return fail(404, "That item is not on your list.");
  return NextResponse.json({ ok: true });
});
