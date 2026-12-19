import { NextResponse } from "next/server";
import { z } from "zod";
import { accountFor } from "@/lib/account";
import { authClient } from "@/lib/auth";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";
import { tooManyRecentCalls } from "@/lib/throttle";

const Body = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code from your email."),
});

/** Finish the email change with the code sent to the new address. */
export const POST = handle(async (req: Request) => {
  const a = await accountFor();
  if (!a) return fail(401, "Sign in first.");
  if (!a.real || !a.view.canChangeEmail) return fail(403, "This account's email can't be changed here.");
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Enter the 6-digit code from your email.");
  if (tooManyRecentCalls(`emailchangeverify:${a.userId}`, 8, 10)) return fail(429, "Too many tries. Please wait a few minutes and ask for a new code.");
  const { error } = await (await authClient()).auth.verifyOtp({ email: p.data.email, token: p.data.code, type: "email_change" });
  if (error) return fail(400, "That code isn't right, or it has expired. Check it, or ask for a new one.");
  must(await db().from("users").update({ email: p.data.email }).eq("user_id", a.userId));
  const fresh = await accountFor();
  return NextResponse.json(fresh?.view ?? { ...a.view, email: p.data.email });
});
