import { NextResponse } from "next/server";
import { z } from "zod";
import { authClient } from "@/lib/auth";
import { fail, handle } from "@/lib/http";
import { tooManyRecentCalls } from "@/lib/throttle";

const Body = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(120) });

/** Send a 6-digit sign-in code to an email address. Creates the account on first use. */
export const POST = handle(async (req: Request) => {
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Enter a valid email address.");
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (tooManyRecentCalls(`email:${p.data.email}`, 4, 10) || tooManyRecentCalls(`emailip:${ip}`, 12, 10)) {
    return fail(429, "Too many tries. Please wait a few minutes and try again.");
  }
  const sb = await authClient();
  const { error } = await sb.auth.signInWithOtp({ email: p.data.email, options: { shouldCreateUser: true } });
  if (error) {
    console.error("[email sign-in]", error.status, error.message);
    if (error.status === 429) return fail(429, "We've sent too many codes just now. Please wait a few minutes and try again.");
    return fail(502, "We couldn't send the code. Please try again, or sign in with Google.");
  }
  return NextResponse.json({ ok: true });
});
