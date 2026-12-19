import { NextResponse } from "next/server";
import { fail, handle } from "@/lib/http";
import { supplierProfile } from "@/lib/data/suppliers";
import { readyVendor } from "@/lib/supplier-guard";

export const GET = handle(async (_req: Request, ctx: { params: Promise<{ supplierId: string }> }) => {
  const r = await readyVendor({ write: false });
  if (r.error) return r.error;
  const { supplierId } = await ctx.params;
  const p = await supplierProfile(supplierId, { readyOnly: true });
  if (!p) return fail(404, "Supplier not found.");
  return NextResponse.json(p);
});
