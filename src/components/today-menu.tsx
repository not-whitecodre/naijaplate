"use client";

import { useCallback, useEffect, useState } from "react";
import type { VendorDetail } from "@/lib/contract";
import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";
import { readJson } from "@/components/session";
import { Button } from "@/components/ui/button";
import { StateNotice } from "@/components/ui/notice";
import { Price } from "@/components/ui/price";
import { LoadingCard } from "@/components/ui/skeleton";
import { setAvailability } from "@/mocks/api";

/*
  The vendor's "Today" list: every dish with one large switch.
  Off means sold out for today only; it resets at midnight on its own.
*/

type Load = { kind: "loading" } | { kind: "error" } | { kind: "ready"; vendor: VendorDetail };

export function TodayMenu({ vendorId }: { vendorId: string }) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ tone: "ok" | "danger"; text: string } | null>(null);

  const fetchMenu = useCallback(async () => {
    setLoad({ kind: "loading" });
    try {
      const vendor = await fetch(`/api/vendors/${encodeURIComponent(vendorId)}`, { cache: "no-store" }).then((r) =>
        readJson<VendorDetail>(r),
      );
      setLoad({ kind: "ready", vendor });
    } catch {
      setLoad({ kind: "error" });
    }
  }, [vendorId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchMenu();
  }, [fetchMenu]);

  async function toggle(menuItemId: string, name: string, available: boolean) {
    if (busy || load.kind !== "ready") return;
    setBusy(menuItemId);
    setNote(null);
    try {
      const res = await setAvailability(menuItemId, available);
      setLoad({
        kind: "ready",
        vendor: {
          ...load.vendor,
          menu: load.vendor.menu.map((m) => (m.menuItemId === menuItemId ? { ...m, availableToday: available } : m)),
        },
      });
      setNote({
        tone: "ok",
        text: available
          ? `${name} is available again.`
          : res.eatersReplanned > 0
            ? `${name} is sold out for today. ${res.eatersReplanned} ${res.eatersReplanned === 1 ? "person's plan is" : "people's plans are"} being updated.`
            : `${name} is sold out for today.`,
      });
    } catch (err) {
      setNote({ tone: "danger", text: err instanceof Error ? err.message : "That didn't save. Try again." });
    } finally {
      setBusy(null);
    }
  }

  if (load.kind === "loading") return <LoadingCard label="Loading your menu" />;
  if (load.kind === "error") {
    return (
      <StateNotice
        tone="danger"
        icon="offline"
        title="Couldn't load your menu"
        live
        action={<Button variant="secondary" icon="refresh" onClick={() => void fetchMenu()}>Try again</Button>}
      >
        Check your connection, then try again.
      </StateNotice>
    );
  }

  const menu = load.vendor.menu;

  return (
    <section aria-labelledby="today-h" className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <h2 id="today-h" className="text-xl font-medium">
          Your menu today
        </h2>
        <p className="text-[15px] text-muted">Switch a dish off when it sells out. It comes back on by itself tomorrow.</p>
      </div>

      <div aria-live="polite" className="empty:hidden">
        {note && (
          <p
            className={cx(
              "flex items-start gap-2 rounded-control px-4 py-3 text-sm font-medium",
              note.tone === "ok" ? "bg-ok-tint text-ok" : "bg-danger-tint text-danger",
            )}
          >
            <Icon name={note.tone === "ok" ? "check" : "alert"} size={18} className="mt-px" />
            {note.text}
          </p>
        )}
      </div>

      {menu.length === 0 ? (
        <p className="text-muted">No dishes on your menu yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface">
          {menu.map((m) => {
            const on = m.availableToday;
            const saving = busy === m.menuItemId;
            return (
              <li key={m.menuItemId} className="flex items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className={cx("font-medium", !on && "text-muted")}>{m.name}</p>
                  <p className="text-sm text-muted">
                    <Price amount={m.priceNgn} className="font-normal" />
                    {m.portion ? ` · ${m.portion}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={`${m.name} available today`}
                  disabled={busy !== null}
                  onClick={() => void toggle(m.menuItemId, m.name, !on)}
                  className={cx(
                    "flex min-h-12 shrink-0 items-center gap-2.5 rounded-full border py-1.5 pr-4 pl-1.5 text-sm font-medium whitespace-nowrap transition-colors disabled:opacity-60",
                    on ? "border-ok/30 bg-ok-tint text-ok" : "border-danger/30 bg-danger-tint text-danger",
                  )}
                >
                  <span
                    aria-hidden
                    className={cx(
                      "grid size-8 place-items-center rounded-full bg-surface",
                      saving && "animate-pulse motion-reduce:animate-none",
                    )}
                  >
                    <Icon name={on ? "check" : "x"} size={16} />
                  </span>
                  {saving ? "Saving…" : on ? "Available" : "Sold out"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
