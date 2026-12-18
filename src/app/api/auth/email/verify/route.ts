import { NextResponse } from "next/server";
import { z } from "zod";
import { authClient } from "@/lib/auth";
import { finishSignIn } from "@/lib/auth-users";
import { fail, handle } from "@/lib/http";
import { tooManyRecentCalls } from "@/lib/throttle";

const Body = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code from your email."),
});

/** Check the 6-digit code. On success the person is signed in; the answer is the same SessionUser as GET /api/session. */
export const POST = handle(async (req: Request) => {
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Enter the 6-digit code from your email.");
  if (tooManyRecentCalls(`verify:${p.data.email}`, 8, 10)) return fail(429, "Too many tries. Please wait a few minutes and ask for a new code.");
  const sb = await authClient();
  const { data, error } = await sb.auth.verifyOtp({ email: p.data.email, token: p.data.code, type: "email" });
  if (error || !data.user) return fail(400, "That code isn't right, or it has expired. Check it, or ask for a new one.");
  const user = await finishSignIn(data.user);
  return NextResponse.json(user);
});
