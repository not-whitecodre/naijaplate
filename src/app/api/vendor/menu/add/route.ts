import { NextResponse } from "next/server";
import { fail, handle } from "@/lib/http";
import { ConfirmSchema } from "@/lib/menu-schema";
import { shopOwner } from "@/lib/shop-guard";
import { saveMenu } from "@/lib/data/intake";

const Body = ConfirmSchema("Add at least one dish.");

/** Add dishes after intake. Read them back first with POST /api/intake/menu. A dish with the same name is skipped. */
export const POST = handle(async (req: Request) => {
  const r = await shopOwner({ write: true, needMenu: true });
  if (r.error) return r.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Check the dishes and try again.");
  return NextResponse.json(await saveMenu(r.vendor.vendor_id, p.data, { complete: false }));
});
