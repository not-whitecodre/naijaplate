"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { DemoUser, SessionUser } from "@/lib/contract";
import { nextLabelFor, nextPathFor, postJson, readJson } from "@/components/session";
import { DemoUserCard } from "@/components/demo-user-card";
import { ButtonLink, Button } from "@/components/ui/button";
import { StateNotice } from "@/components/ui/notice";
import { LoadingCard } from "@/components/ui/skeleton";
import { Icon } from "@/components/icons";

/*
  The demo account switcher. Reads GET /api/demo-users and GET /api/session,
  switches with POST /api/session { userId }, signs out with DELETE.
  The session is an httpOnly cookie, so plain same-origin fetch is enough.
*/

type Load = { kind: "loading" } | { kind: "error" } | { kind: "ready"; users: DemoUser[] };

export function DemoSwitcher({ onSwitched }: { onSwitched?: (user: SessionUser) => void } = {}) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [current, setCurrent] = useState<SessionUser | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [switchError, setSwitchError] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    try {
      const [users, session] = await Promise.all([
        fetch("/api/demo-users", { cache: "no-store" }).then((r) => readJson<DemoUser[]>(r)),
        fetch("/api/session", { cache: "no-store" }).then((r) => readJson<SessionUser | null>(r)),
      ]);
      setLoad({ kind: "ready", users });
      setCurrent(session);
    } catch {
      setLoad({ kind: "error" });
    }
  }, []);

  useEffect(() => {
    // Initial load from the API; state updates happen after the awaits.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchAll();
  }, [fetchAll]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const userId = submitter?.value;
    if (!userId || busyId) return;
    setBusyId(userId);
    setSwitchError(null);
    try {
      const user = await postJson<SessionUser>("/api/session", { userId });
      setCurrent(user);
      onSwitched?.(user);
    } catch (err) {
      setSwitchError(err instanceof Error ? err.message : "That didn't work. Try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function signOut() {
    setBusyId("signout");
    try {
      await fetch("/api/session", { method: "DELETE" }).then((r) => readJson<null>(r));
      setCurrent(null);
    } catch {
      setSwitchError("Couldn't sign out. Try again.");
    } finally {
      setBusyId(null);
    }
  }

  if (load.kind === "loading") {
    return (
      <div className="flex flex-col gap-4">
        <LoadingCard label="Loading demo accounts" />
        <LoadingCard label="Loading demo accounts" />
      </div>
    );
  }

  if (load.kind === "error") {
    return (
      <StateNotice
        tone="danger"
        icon="offline"
        title="Couldn't load the demo accounts"
        live
        action={
          <Button variant="secondary" icon="refresh" onClick={() => { setLoad({ kind: "loading" }); void fetchAll(); }}>
            Try again
          </Button>
        }
      >
        Check your connection, then try again.
      </StateNotice>
    );
  }

  const eaters = load.users.filter((u) => u.role === "eater");
  const vendors = load.users.filter((u) => u.role === "vendor");
  const suppliers = load.users.filter((u) => u.role === "supplier");
  const next = current ? { href: nextPathFor(current), label: nextLabelFor(current) } : null;

  return (
    <div className="flex flex-col gap-8">
      <div aria-live="polite" className="empty:hidden">
        {current && next && (
          <div className="flex flex-col gap-4 rounded-card border border-primary/20 bg-primary-tint p-5">
            <p className="flex items-center gap-2 text-[15px]">
              <Icon name="check" className="text-primary" />
              <span>
                Signed in as <span className="font-medium">{current.displayName}</span>
              </span>
            </p>
            <div className="flex flex-col gap-3 min-[400px]:flex-row">
              <ButtonLink href={next.href} size="lg" iconAfter="arrow-right" block>
                {next.label}
              </ButtonLink>
              <Button variant="ghost" onClick={() => void signOut()} disabled={busyId !== null}>
                Sign out
              </Button>
            </div>
          </div>
        )}
      </div>

      {switchError && (
        <p role="alert" className="flex items-center gap-2 rounded-control bg-danger-tint px-4 py-3 text-sm font-medium text-danger">
          <Icon name="alert" size={18} />
          {switchError}
        </p>
      )}

      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-8">
        {[
          { title: "People who buy food", users: eaters },
          { title: "Vendors", users: vendors },
          { title: "Suppliers", users: suppliers },
        ].map((group) =>
          group.users.length === 0 ? null : (
            <fieldset key={group.title} className="flex flex-col gap-4">
              <legend className="mb-4 text-xs font-medium tracking-[0.08em] text-muted uppercase">
                {group.title} · {group.users.length}
              </legend>
              {group.users.map((u) => (
                <DemoUserCard
                  key={u.userId}
                  user={u}
                  current={current?.userId === u.userId}
                  busy={busyId === u.userId}
                  disabled={busyId !== null}
                />
              ))}
            </fieldset>
          ),
        )}
      </form>
    </div>
  );
}
