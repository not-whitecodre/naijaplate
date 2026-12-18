import { NextResponse } from "next/server";
import { z } from "zod";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";
import { intakeUser } from "@/lib/intake-guard";
import { setLocation, stateOf, vendorForOwner } from "@/lib/data/intake";

const Body = z.object({ areaId: z.string().min(1).max(40), landmark: z.string().trim().max(120).nullish() });

export const POST = handle(async (req: Request) => {
  const r = await intakeUser({ needVendor: true });
  if (r.error) return r.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, "Choose your area.");
  const area = must(await db().from("areas").select("area_id").eq("area_id", p.data.areaId).limit(1)) as unknown[];
  if (!area.length) return fail(400, "Unknown area.");
  await setLocation(r.vendor!.vendor_id, p.data.areaId, p.data.landmark || null);
  return NextResponse.json(stateOf(await vendorForOwner(r.user.userId)));
});
