import { NextResponse } from "next/server";
import { handle } from "@/lib/http";
import { profileFromOwner } from "@/lib/data/suppliers";
import { supplierOwner } from "@/lib/supplier-guard";

export const GET = handle(async () => {
  const r = await supplierOwner({ write: false });
  if (r.error) return r.error;
  return NextResponse.json(profileFromOwner(r.supplier!));
});
