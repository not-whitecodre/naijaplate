import { NextResponse } from "next/server";
import { fail, handle } from "@/lib/http";
import { ConfirmSchema } from "@/lib/menu-schema";
import { intakeUser } from "@/lib/intake-guard";
import { saveMenu, stateOf, vendorForOwner } from "@/lib/data/intake";

const Body = ConfirmSchema("Your menu needs at least one dish.");

/** The vendor tapped "Yes, save my menu". */
export const POST = handle(async (req: Request) => {
  const r = await intakeUser({ needVendor: true });
  if (r.error) return r.error;
  const v = r.vendor!;
  if (v.intake_complete) return fail(409, "Your menu is already saved.");
  if (!v.area_id) return fail(409, "Tell us where your shop is first.");
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Check your menu and try again.");
  const saved = await saveMenu(v.vendor_id, p.data);
  return NextResponse.json({ ...stateOf(await vendorForOwner(r.user.userId)), menuItemIds: saved.menuItemIds });
});
