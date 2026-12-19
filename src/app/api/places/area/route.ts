import { NextResponse } from "next/server";
import { fail, handle } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import { inIlorin, nearestArea } from "@/lib/geo";
import { tooManyRecentCalls } from "@/lib/throttle";

/**
 * Which NaijaPlate area a point belongs to. For eaters whose area isn't in the list: they search for their place,
 * we answer with the nearest area, and the point is forgotten (nothing is stored).
 */
export const GET = handle(async (req: Request) => {
  const user = await getSessionUser();
  if (!user) return fail(401, "Sign in first.");
  const sp = new URL(req.url).searchParams;
  const lat = Number(sp.get("lat"));
  const lng = Number(sp.get("lng"));
  if (!sp.get("lat") || !sp.get("lng") || !Number.isFinite(lat) || !Number.isFinite(lng)) return fail(400, "Pick a place first.");
  if (!inIlorin(lat, lng)) return fail(400, "That place is outside Ilorin. NaijaPlate only covers Ilorin for now.");
  if (tooManyRecentCalls(`places-area:${user.userId}`, 40, 10)) return fail(429, "Too many searches. Please wait a minute and try again.");
  const area = await nearestArea(lat, lng);
  if (!area) return fail(404, "We couldn't match that place to an area. Choose the closest one from the list.");
  return NextResponse.json(area);
});
