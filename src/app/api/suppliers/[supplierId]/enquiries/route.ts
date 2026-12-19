import { NextResponse } from "next/server";
import { z } from "zod";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";
import { enquiryById, supplierProfile } from "@/lib/data/suppliers";
import { readyVendor } from "@/lib/supplier-guard";
import { tooManyRecentCalls } from "@/lib/throttle";

const Body = z.object({
  itemId: z.string().min(1).max(40).nullish(),
  note: z.string().trim().min(2, "Say what you need, in a few words.").max(140, "Keep it under 140 letters."),
});

/** A vendor sends a short enquiry. The supplier answers with one tap. */
export const POST = handle(async (req: Request, ctx: { params: Promise<{ supplierId: string }> }) => {
  const r = await readyVendor({ write: false }) // sample vendors may send, so the sample loop can be tried end to end;
  if (r.error) return r.error;
  const { supplierId } = await ctx.params;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Check your message and try again.");
  if (tooManyRecentCalls(`enquiry:${r.user.userId}`, 15, 60)) return fail(429, "You have sent a lot of enquiries. Please wait a little.");
  const supplier = await supplierProfile(supplierId, { readyOnly: true });
  if (!supplier) return fail(404, "Supplier not found.");
  let itemName: string | null = null;
  let itemId: string | null = null;
  if (p.data.itemId) {
    const item = supplier.items.find((i) => i.itemId === p.data.itemId);
    if (!item) return fail(400, "That item is not on this supplier's list.");
    itemName = item.name;
    itemId = item.itemId;
  }
  const rows = must(
    await db().from("supplier_enquiries").insert({ supplier_id: supplierId, vendor_id: r.vendorId, item_id: itemId, item_name: itemName, note: p.data.note }).select("enquiry_id"),
  ) as { enquiry_id: string }[];
  return NextResponse.json(await enquiryById(rows[0].enquiry_id), { status: 201 });
});
