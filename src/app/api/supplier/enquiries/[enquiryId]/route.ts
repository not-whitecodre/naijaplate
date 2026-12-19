import { NextResponse } from "next/server";
import { z } from "zod";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";
import { enquiryById } from "@/lib/data/suppliers";
import { supplierOwner } from "@/lib/supplier-guard";

const Body = z.object({ status: z.enum(["seen", "can_supply", "cannot_supply"]) });

/** The supplier answers with one tap. */
export const PATCH = handle(async (req: Request, ctx: { params: Promise<{ enquiryId: string }> }) => {
  const r = await supplierOwner({ write: false, needReady: true }) // sample suppliers may answer, so the sample loop can be tried end to end;
  if (r.error) return r.error;
  const { enquiryId } = await ctx.params;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, "Choose Seen, Can supply or Can't supply.");
  const rows = must(
    await db().from("supplier_enquiries").update({ status: p.data.status, updated_at: new Date().toISOString() }).eq("enquiry_id", enquiryId).eq("supplier_id", r.supplier!.supplier_id).select("enquiry_id"),
  ) as unknown[];
  if (!rows.length) return fail(404, "That enquiry is not yours.");
  return NextResponse.json(await enquiryById(enquiryId));
});
