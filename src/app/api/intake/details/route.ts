import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, handle } from "@/lib/http";
import { intakeUser } from "@/lib/intake-guard";
import { VendorTypeOther } from "@/lib/vendor-type";
import { setDetails, stateOf, vendorForOwner } from "@/lib/data/intake";

const Time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const Body = z
  .object({
    vendorType: z.enum(["canteen", "street kitchen", "grill stand", "fruit stall", "other"]),
    vendorTypeOther: VendorTypeOther.nullish(),
    openDays: z.array(z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])).min(1, "Choose at least one day."),
    openFrom: Time,
    openTo: Time,
  })
  .refine((b) => b.openFrom < b.openTo, { message: "Closing time must be after opening time." });

export const POST = handle(async (req: Request) => {
  const r = await intakeUser({ needVendor: true });
  if (r.error) return r.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Check the answers and try again.");
  await setDetails({ vendorId: r.vendor!.vendor_id, ...p.data, openDays: [...new Set(p.data.openDays)], notes: r.vendor!.notes });
  return NextResponse.json(stateOf(await vendorForOwner(r.user.userId)));
});
