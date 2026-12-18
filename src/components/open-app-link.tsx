"use client";

import Link from "next/link";
import { nextPathFor, useSession } from "@/components/session";
import { buttonClass } from "@/components/ui/button";

/** "Open the app" for signed-in people on pages outside the app (404, offline). */
export function OpenAppLink() {
  const { state } = useSession();
  if (state.kind !== "ready" || !state.user) return null;
  return (
    <Link href={nextPathFor(state.user)} className={buttonClass({ size: "lg", block: true })}>
      Open the app
    </Link>
  );
}
