import { NextResponse } from "next/server";
import { handle } from "@/lib/http";
import { enquiriesFor } from "@/lib/data/suppliers";
import { readyVendor } from "@/lib/supplier-guard";

/** The enquiries this vendor has sent, with the supplier's answers. */
export const GET = handle(async () => {
  const r = await readyVendor({ write: false });
  if (r.error) return r.error;
  return NextResponse.json(await enquiriesFor({ vendorId: r.vendorId }));
});
