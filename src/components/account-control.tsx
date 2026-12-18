"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSession } from "@/components/session";

/** Header control: sample users switch accounts, real users sign out. */
export function AccountControl() {
  const { state } = useSession();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const cls = "inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-medium text-primary";

  if (state.kind !== "ready" || !state.user) return null;

  if (state.user.isSample) {
    return (
      <Link href="/signin?sample=1" className={cls}>
        Switch
      </Link>
    );
  }

  async function signOut() {
    setBusy(true);
    try {
      await fetch("/api/auth/signout", { method: "POST" });
    } finally {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <button type="button" className={cls} onClick={() => void signOut()} disabled={busy}>
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
