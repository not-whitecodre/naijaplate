import { NextResponse } from "next/server";
import { z } from "zod";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";
import { getSessionUser, sessionUserById } from "@/lib/session";

const Body = z.object({ role: z.enum(["eater", "vendor", "supplier"]) });

/** A new person chooses: eater, vendor or supplier. Only once. */
export const POST = handle(async (req: Request) => {
  const user = await getSessionUser();
  if (!user) return fail(401, "Sign in first.");
  if (user.isSample) return fail(403, "Sample accounts already have a role.");
  if (user.role) return fail(409, "You have already chosen.");
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, 'Send { role: "eater" }, { role: "vendor" } or { role: "supplier" }.');
  must(await db().from("users").update({ role: parsed.data.role }).eq("user_id", user.userId).is("role", null));
  return NextResponse.json(await sessionUserById(user.userId));
});
