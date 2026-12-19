"use client";

import { useEffect, useState } from "react";
import type { DemoUser, SessionUser } from "@/lib/contract";
import { Dialog } from "@/components/dialog";
import { Icon } from "@/components/icons";
import { postJson, readJson } from "@/components/session";
import { Skeleton } from "@/components/ui/skeleton";

/** "Try a sample account": compact rows, one tap to enter. Roles shown with icons. */

// Same colours as the app's sides: meals blue, shop amber, supplies green.
const ROLE_LOOK = {
  eater: { icon: "plate", tone: "bg-primary-tint text-primary", text: "plans meals" },
  vendor: { icon: "store", tone: "bg-warn-tint text-warn", text: "sells food" },
  supplier: { icon: "crate", tone: "bg-ok-tint text-ok", text: "sells ingredients" },
} as const;

export function SampleAccountsDialog({ onClose, onEnter }: { onClose: () => void; onEnter: (user: SessionUser) => void }) {
  const [users, setUsers] = useState<DemoUser[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/demo-users", { cache: "no-store" })
      .then((r) => readJson<DemoUser[]>(r))
      .then(setUsers)
      .catch(() => setFailed(true));
  }, []);

  async function enter(id: string) {
    if (busy) return;
    setBusy(id);
    setError(null);
    try {
      onEnter(await postJson<SessionUser>("/api/session", { userId: id }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't work. Try again.");
      setBusy(null);
    }
  }

  return (
    <Dialog title="Try a sample account" onClose={onClose}>
      <p className="px-2 pb-3 text-sm text-muted">Fictional people and vendors in Ilorin. Anyone can use these, so don&apos;t type anything personal.</p>
      {failed && <p className="px-2 py-3 text-sm text-danger">Couldn&apos;t load the sample accounts. Check your connection and try again.</p>}
      {!users && !failed && (
        <div className="flex flex-col gap-2 p-1" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 rounded-control" />
          ))}
        </div>
      )}
      {users && (
        <ul className="flex flex-col">
          {users.map((u) => {
            const kind = ROLE_LOOK[u.role === "vendor" || u.role === "supplier" ? u.role : "eater"];
            return (
              <li key={u.userId}>
                <button
                  type="button"
                  onClick={() => void enter(u.userId)}
                  disabled={busy !== null}
                  className="flex min-h-12 w-full items-center gap-3 rounded-control px-2 py-1.5 text-left hover:bg-canvas disabled:opacity-60"
                >
                  <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-tint text-sm font-semibold text-primary">
                    {u.displayName.charAt(0)}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[15px] font-medium">{u.displayName.replace(/\s*\(sample\)\s*$/i, "")}</span>
                    <span className="truncate text-[13px] text-muted">{u.blurb}</span>
                  </span>
                  <span className={`grid size-8 shrink-0 place-items-center rounded-full ${kind.tone}`}>
                    <Icon name={busy === u.userId ? "refresh" : kind.icon} size={16} className={busy === u.userId ? "animate-spin motion-reduce:animate-none" : ""} />
                    <span className="sr-only">{kind.text}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {error && (
        <p role="alert" className="px-2 pt-2 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </Dialog>
  );
}
