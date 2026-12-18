import { NextResponse } from "next/server";
import { fail, handle } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import { inIlorin, landmarksNear, nearestArea } from "@/lib/geo";
import { tooManyRecentCalls } from "@/lib/throttle";

/** For a pin: the area it falls in, and well-known places close by to use as a landmark. */
export const GET = handle(async (req: Request) => {
  const user = await getSessionUser();
  if (!user) return fail(401, "Sign in first.");
  const sp = new URL(req.url).searchParams;
  const lat = Number(sp.get("lat"));
  const lng = Number(sp.get("lng"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return fail(400, "Pick a spot on the map first.");
  if (!inIlorin(lat, lng)) return fail(400, "That spot is outside Ilorin. NaijaPlate only covers Ilorin for now.");
  if (tooManyRecentCalls(`places:${user.userId}`, 40, 10)) return fail(429, "Too many searches. Please wait a minute and try again.");
  const area = await nearestArea(lat, lng);
  let landmarks: Awaited<ReturnType<typeof landmarksNear>> = [];
  try {
    landmarks = await landmarksNear(lat, lng);
  } catch (e) {
    console.error("[places]", (e as Error).message); // the area still comes back; landmarks are a bonus
  }
  return NextResponse.json({ area, landmarks });
});
