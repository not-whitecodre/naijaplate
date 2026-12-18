import { NextResponse } from "next/server";
import { z } from "zod";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";
import { intakeUser } from "@/lib/intake-guard";
import { inIlorin, nearestArea } from "@/lib/geo";
import { setLocation, stateOf, vendorForOwner } from "@/lib/data/intake";

// Either a pin (the shop's exact spot: from the phone's location or dropped on the map) or, as a fallback, an area.
const Body = z
  .object({
    pin: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180), fromDevice: z.boolean().default(false) }).nullish(),
    areaId: z.string().min(1).max(40).nullish(),
    landmark: z.string().trim().max(120).nullish(),
    directions: z.string().trim().max(200).nullish(),
  })
  .refine((b) => b.pin || b.areaId, { message: "Drop a pin on the map, or choose your area." });

export const POST = handle(async (req: Request) => {
  const r = await intakeUser({ needVendor: true });
  if (r.error) return r.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Drop a pin on the map, or choose your area.");
  const b = p.data;
  let areaId = b.areaId ?? null;
  if (b.pin) {
    if (!inIlorin(b.pin.lat, b.pin.lng)) return fail(400, "That spot is outside Ilorin. NaijaPlate only covers Ilorin for now.");
    areaId = (await nearestArea(b.pin.lat, b.pin.lng))?.areaId ?? areaId;
  }
  if (!areaId) return fail(400, "We couldn't work out your area. Choose it from the list.");
  const area = must(await db().from("areas").select("area_id").eq("area_id", areaId).limit(1)) as unknown[];
  if (!area.length) return fail(400, "Unknown area.");
  await setLocation(r.vendor!.vendor_id, { areaId, landmark: b.landmark || null, directions: b.directions || null, pin: b.pin ?? null });
  return NextResponse.json(stateOf(await vendorForOwner(r.user.userId)));
});
