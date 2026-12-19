import { NextResponse } from "next/server";
import { handle } from "@/lib/http";
import { enquiriesFor } from "@/lib/data/suppliers";
import { supplierOwner } from "@/lib/supplier-guard";

export const GET = handle(async () => {
  const r = await supplierOwner({ write: false, needReady: true });
  if (r.error) return r.error;
  return NextResponse.json(await enquiriesFor({ supplierId: r.supplier!.supplier_id }));
});
