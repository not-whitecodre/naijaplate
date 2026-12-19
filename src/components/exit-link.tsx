"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "@/components/session";
import { toast } from "@/components/toast";

/** "Sign out" as a quiet text link, for first-run screens. */
export function ExitLink() {
  const { state } = useSession();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  if (state.kind !== "ready" || !state.user) return null;
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await fetch("/api/auth/signout", { method: "POST" });
          localStorage.removeItem("np-last-plan");
          toast("Signed out.");
        } catch {}
        router.push("/signin");
        router.refresh();
      }}
      className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-muted hover:text-ink"
    >
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
