"use client";

import { toast } from "@/components/toast";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { useSession } from "@/components/session";
import { SampleBadge } from "@/components/ui/badge";
import { RailLabel, RailTip } from "@/components/rail-label";

/* Account controls: every account can sign out; sample accounts can also switch. */

export function useSignOut() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setBusy(true);
    try {
      await fetch("/api/auth/signout", { method: "POST" }); // clears Google and sample sessions
      try {
        localStorage.removeItem("np-last-plan"); // the offline copy of the plan belongs to this account
      } catch {}
      toast("Signed out.");
    } finally {
      router.push("/");
      router.refresh();
    }
  }
  return { busy, signOut };
}

const initial = (name: string) => name.trim().charAt(0).toUpperCase() || "?";

/** Phones: an avatar button that opens a small menu with the name, Switch and Sign out. */
export function AccountMenu() {
  const { state } = useSession();
  const { busy, signOut } = useSignOut();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  if (state.kind !== "ready" || !state.user) return null;
  const user = state.user;

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="account-menu"
        onClick={() => setOpen(!open)}
        className="grid size-11 place-items-center rounded-full"
      >
        <span className="grid size-9 place-items-center rounded-full bg-primary-tint text-sm font-semibold text-primary">{initial(user.displayName)}</span>
        <span className="sr-only">Account menu</span>
      </button>
      {open && (
        <div id="account-menu" className="absolute top-full right-0 z-40 mt-2 flex w-64 flex-col gap-1 rounded-card border border-line bg-surface p-2 shadow-[0_18px_40px_-20px_rgba(15,27,51,.45)]">
          <div className="flex flex-col gap-1.5 px-3 py-2">
            <p className="font-medium break-words">{user.displayName}</p>
            {user.isSample && <SampleBadge />}
          </div>
          {user.role !== null && !user.needsOnboarding && (
            <Link href="/account" onClick={() => setOpen(false)} className="flex min-h-11 items-center gap-2.5 rounded-control px-3 text-[15px] font-medium hover:bg-canvas">
              <Icon name="user" size={18} />
              Account
            </Link>
          )}
          {user.isSample && (
            <Link href="/signin?sample=1" className="flex min-h-11 items-center gap-2.5 rounded-control px-3 text-[15px] font-medium hover:bg-canvas">
              <Icon name="switch" size={18} />
              Switch account
            </Link>
          )}
          <button
            type="button"
            onClick={() => void signOut()}
            disabled={busy}
            className="flex min-h-11 items-center gap-2.5 rounded-control px-3 text-left text-[15px] font-medium text-danger hover:bg-danger-tint"
          >
            <Icon name="logout" size={18} />
            {busy ? "Signing out…" : "Sign out"}
          </button>
        </div>
      )}
    </div>
  );
}

/** Laptops: the sidebar's account card. Name on its own line, buttons never wrap; icon-only in the rail. */
export function AccountCard() {
  const { state } = useSession();
  const path = usePathname();
  const { busy, signOut } = useSignOut();
  if (state.kind !== "ready" || !state.user) return null;
  const user = state.user;
  const btn =
    "group relative inline-flex min-h-11 min-w-[7.5rem] flex-1 items-center justify-center gap-1.5 rounded-control border border-line px-3 text-sm font-medium whitespace-nowrap rail:size-11 rail:min-w-0 rail:flex-none rail:px-0";
  return (
    <div className="flex flex-col gap-3 rounded-control border border-line p-3 rail:items-center rail:border-0 rail:p-0">
      <Link
        href="/account"
        aria-current={path === "/account" ? "page" : undefined}
        className="-m-1.5 flex items-center gap-2.5 rounded-control p-1.5 hover:bg-canvas aria-[current=page]:bg-primary-tint rail:m-0 rail:p-0"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-tint text-sm font-semibold text-primary">
          <span aria-hidden>{initial(user.displayName)}</span>
        </span>
        <span className="sr-only">Account: {user.displayName}</span>
        <span aria-hidden className="flex min-w-0 flex-1 flex-col gap-0.5 rail:hidden">
          <span className="text-sm leading-snug font-medium break-words">{user.displayName}</span>
          {user.vendorName && <span className="text-[13px] leading-snug break-words text-muted">{user.vendorName}</span>}
        </span>
        <Icon name="chevron-right" size={16} className="shrink-0 text-muted rail:hidden" />
        <RailTip label="Account" />
      </Link>
      {user.isSample && (
        <span className="rail:hidden">
          <SampleBadge />
        </span>
      )}
      <div className="flex gap-2 rail:flex-col">
        {user.isSample && (
          <Link href="/signin?sample=1" className={`${btn} text-primary hover:bg-primary-tint`}>
            <Icon name="switch" size={16} className="shrink-0" />
            <RailLabel>Switch</RailLabel>
          </Link>
        )}
        <button type="button" onClick={() => void signOut()} disabled={busy} className={`${btn} text-danger hover:bg-danger-tint`}>
          <Icon name="logout" size={16} className="shrink-0" />
          <RailLabel>{busy ? "Signing out…" : "Sign out"}</RailLabel>
        </button>
      </div>
    </div>
  );
}

/** Kept for screens outside the shell (vendor intake). */
export const AccountControl = AccountMenu;
