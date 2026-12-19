import { NextResponse } from "next/server";
import { handle } from "@/lib/http";
import { getSessionUser } from "@/lib/session";

/**
 * Where the Android app opens. The shell loads this address, and the server answers with a redirect to the right
 * screen for whoever is signed in (or the sign-in page), so the app never shows a page it will leave a moment later.
 */
export const GET = handle(async (req: Request) => {
  const user = await getSessionUser();
  let path = "/signin";
  if (user) {
    const home = { eater: "/plan", vendor: "/vendor", supplier: "/supplier", admin: "/plan" } as const;
    const setup = { eater: "/onboarding/eater", vendor: "/vendor/intake", supplier: "/supplier/setup", admin: "/plan" } as const;
    path = user.role === null ? "/welcome" : user.needsOnboarding ? setup[user.role] : home[user.role];
  }
  return NextResponse.redirect(new URL(`${path}?source=app`, req.url), 307);
});
