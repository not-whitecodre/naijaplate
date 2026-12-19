import { NextResponse } from "next/server";
import { z } from "zod";
import { accountFor } from "@/lib/account";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";

const Body = z.object({ displayName: z.string().trim().min(2, "Use at least 2 letters.").max(60, "Keep it under 60 letters.") });

export const GET = handle(async () => {
  const a = await accountFor();
  if (!a) return fail(401, "Sign in first.");
  return NextResponse.json(a.view);
});

/** Change the name shown to you. A vendor's shop name is changed in Shop details. */
export const PATCH = handle(async (req: Request) => {
  const a = await accountFor();
  if (!a) return fail(401, "Sign in first.");
  if (!a.real) return fail(403, "Sample accounts can't be changed.");
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Check the name and try again.");
  must(await db().from("users").update({ display_name: p.data.displayName }).eq("user_id", a.userId));
  return NextResponse.json({ ...a.view, displayName: p.data.displayName });
});
