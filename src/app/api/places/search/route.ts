import { NextResponse } from "next/server";
import { fail, handle } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import { searchPlaces } from "@/lib/geo";
import { tooManyRecentCalls } from "@/lib/throttle";

/** Search for a place in Ilorin by name. Signed-in people only; we ask the public OpenStreetMap search on their behalf. */
export const GET = handle(async (req: Request) => {
  const user = await getSessionUser();
  if (!user) return fail(401, "Sign in first.");
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 3) return NextResponse.json([]);
  if (tooManyRecentCalls(`places:${user.userId}`, 40, 10)) return fail(429, "Too many searches. Please wait a minute and try again.");
  try {
    return NextResponse.json(await searchPlaces(q));
  } catch (e) {
    console.error("[places]", (e as Error).message);
    return fail(502, "Place search isn't available right now. You can still drop a pin on the map.");
  }
});
