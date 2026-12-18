"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { SessionUser } from "@/lib/contract";
import { nextPathFor, useSession } from "@/components/session";
import { Button } from "@/components/ui/button";
import { StateNotice } from "@/components/ui/notice";
import { LoadingCard } from "@/components/ui/skeleton";

/*
  Guard for signed-in pages, done in the browser from GET /api/session
  (no server cookie reads, so nothing for Cache Components to trip on).
  - Not signed in: off to /signin?next=<this page>.
  - Signed in but belongs elsewhere (needs onboarding, other role): off to
    where nextPathFor says, unless `allow` accepts this user here.
*/
export function RequireSession({
  children,
  allow,
  fallback,
}: {
  children: (user: SessionUser) => ReactNode;
  /** Return true to let this user stay on this page. Default: only if this page is where they belong. */
  allow?: (user: SessionUser) => boolean;
  /** What to show while checking; defaults to a generic loading card. */
  fallback?: ReactNode;
}) {
  const { state, refresh } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  const user = state.kind === "ready" ? state.user : null;
  const target = user ? nextPathFor(user) : null;
  const allowed = user ? (allow ? allow(user) : target === pathname) : false;

  useEffect(() => {
    if (state.kind !== "ready") return;
    if (!state.user) router.replace(`/signin?next=${encodeURIComponent(pathname)}`);
    else if (!allowed && target) router.replace(target);
  }, [state, allowed, target, pathname, router]);

  if (state.kind === "error") {
    return (
      <StateNotice
        tone="danger"
        icon="offline"
        title="Couldn't check who is signed in"
        live
        action={<Button variant="secondary" icon="refresh" onClick={() => void refresh()}>Try again</Button>}
      >
        Check your connection, then try again.
      </StateNotice>
    );
  }

  if (!user || !allowed) return <>{fallback ?? <LoadingCard label="Loading" />}</>;
  return <>{children(user)}</>;
}
