import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";
import { getSessionUser, SESSION_COOKIE } from "@/lib/session";

export const GET = handle(async () => NextResponse.json(await getSessionUser()));

const Body = z.object({ userId: z.string().min(1).max(64) });

export const POST = handle(async (req: Request) => {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, "Send { userId }.");
  // Only demo accounts can be switched to without a real sign-in.
  const rows = must(
    await db().from("users").select("user_id").eq("user_id", parsed.data.userId).eq("is_demo", true).limit(1),
  ) as { user_id: string }[];
  if (!rows[0]) return fail(404, "No demo account with that id.");
  (await cookies()).set(SESSION_COOKIE, rows[0].user_id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return NextResponse.json(await getSessionUser());
});

export const DELETE = handle(async () => {
  (await cookies()).delete(SESSION_COOKIE);
  return NextResponse.json(null);
});
