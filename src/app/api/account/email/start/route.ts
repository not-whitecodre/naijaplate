import { NextResponse } from "next/server";
import { z } from "zod";
import { accountFor } from "@/lib/account";
import { authClient } from "@/lib/auth";
import { fail, handle } from "@/lib/http";
import { tooManyRecentCalls } from "@/lib/throttle";

const Body = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(120) });

/** Ask to change the sign-in email. A 6-digit code goes to the NEW address; nothing changes until it is entered. */
export const POST = handle(async (req: Request) => {
  const a = await accountFor();
  if (!a) return fail(401, "Sign in first.");
  if (!a.real) return fail(403, "Sample accounts can't be changed.");
  if (!a.view.canChangeEmail) return fail(403, "Your email comes from your Google account, so it can only be changed there.");
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Enter a valid email address.");
  if (p.data.email === a.view.email?.toLowerCase()) return fail(400, "That is already your email.");
  if (tooManyRecentCalls(`emailchange:${a.userId}`, 3, 10)) return fail(429, "Too many tries. Please wait a few minutes and try again.");
  const { error } = await (await authClient()).auth.updateUser({ email: p.data.email });
  if (error) {
    console.error("[email change]", error.status, error.message);
    if (error.status === 429) return fail(429, "We've sent too many codes just now. Please wait a few minutes and try again.");
    return fail(400, "We couldn't use that address. Check it, or try a different one.");
  }
  return NextResponse.json({ ok: true });
});
