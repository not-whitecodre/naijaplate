import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { authClient } from "@/lib/auth";
import { handle } from "@/lib/http";
import { SESSION_COOKIE } from "@/lib/session";

export const POST = handle(async () => {
  if (process.env.SUPABASE_PUBLISHABLE_KEY) await (await authClient()).auth.signOut();
  (await cookies()).delete(SESSION_COOKIE);
  return NextResponse.json(null);
});
