"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import type { Role } from "@/lib/contract";
import { AccountControl } from "@/components/account-control";
import { AppHeader, Wordmark } from "@/components/brand";
import { cx } from "@/components/cx";
import { Icon, type IconName } from "@/components/icons";
import { useSession } from "@/components/session";
import { RoleLabel } from "@/components/ui/badge";

/*
  One shell for signed-in screens.
  Phones: the top bar plus a bottom tab bar (thumb reach, app feel).
  Laptops (lg+): a left sidebar with the same places, and wider content.
*/

type NavItem = { href: string; label: string; short?: string; icon: IconName; match?: (p: string) => boolean };

export const EATER_NAV: NavItem[] = [
  { href: "/plan", label: "Today's plan", short: "Today", icon: "plate" },
  { href: "/around-me", label: "Around me", icon: "pin", match: (p) => p === "/around-me" || p.startsWith("/vendors/") },
  { href: "/market", label: "Market", icon: "bag" },
  { href: "/profile", label: "Settings", icon: "sliders" },
];

export const VENDOR_NAV: NavItem[] = [
  { href: "/vendor", label: "Today", icon: "grid", match: (p) => p === "/vendor" },
  { href: "/vendor/menu", label: "Menu", icon: "list" },
  { href: "/vendor/questions", label: "Questions", icon: "chat" },
  { href: "/vendor/shop", label: "Shop details", short: "Shop", icon: "store" },
];

const isActive = (item: NavItem, path: string) => (item.match ? item.match(path) : path === item.href || path.startsWith(`${item.href}/`));

/** "Install app" when the browser offers it (Android/desktop Chrome, Edge). */
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
function InstallButton() {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  useEffect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      setEvt(e as InstallEvent);
    };
    const done = () => setEvt(null);
    window.addEventListener("beforeinstallprompt", on);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", on);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  if (!evt) return null;
  return (
    <button
      type="button"
      onClick={async () => {
        await evt.prompt();
        await evt.userChoice.catch(() => undefined);
        setEvt(null);
      }}
      className="flex min-h-11 items-center gap-3 rounded-control px-3 text-[15px] font-medium text-primary hover:bg-primary-tint"
    >
      <Icon name="download" />
      Install app
    </button>
  );
}

function Sidebar({ nav, role }: { nav: NavItem[]; role?: Role }) {
  const path = usePathname();
  const { state } = useSession();
  const user = state.kind === "ready" ? state.user : null;
  return (
    <aside style={{ viewTransitionName: "app-sidebar" }} className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-8 border-r border-line bg-surface px-4 py-6 lg:flex">
      <div className="flex flex-col gap-3 px-2">
        <Link href="/" className="inline-flex min-h-11 items-center self-start rounded-lg" aria-label="NaijaPlate home">
          <Wordmark />
        </Link>
        {role && <RoleLabel role={role} />}
      </div>
      {nav.length > 0 && (
        <nav aria-label="Main" className="flex flex-col gap-1">
          {nav.map((item) => {
            const active = isActive(item, path);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex min-h-11 items-center gap-3 rounded-control px-3 text-[15px] font-medium",
                  active ? "bg-primary-tint text-primary" : "text-ink/80 hover:bg-canvas hover:text-ink",
                )}
              >
                <Icon name={item.icon} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      )}
      <div className="mt-auto flex flex-col gap-2">
        <InstallButton />
        {state.kind === "ready" && !user && (
          <Link href="/signin" className={cx("flex min-h-11 items-center justify-center rounded-control bg-primary px-4 text-[15px] font-medium text-white hover:bg-primary-strong")}>
            Sign in
          </Link>
        )}
        {user && (
          <div className="flex items-center justify-between gap-2 rounded-control border border-line px-3 py-2">
            <span className="flex min-w-0 items-center gap-2.5">
              <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-tint text-sm font-semibold text-primary">
                {user.displayName.trim().charAt(0).toUpperCase() || "?"}
              </span>
              <span className="truncate text-sm font-medium">{user.displayName}</span>
            </span>
            <AccountControl />
          </div>
        )}
      </div>
    </aside>
  );
}

function TabBar({ nav }: { nav: NavItem[] }) {
  const path = usePathname();
  if (nav.length === 0) return null;
  return (
    <nav
      aria-label="Main"
      data-tabbar
      style={{ viewTransitionName: "app-tabbar" }}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="mx-auto grid max-w-xl" style={{ gridTemplateColumns: `repeat(${nav.length}, minmax(0, 1fr))` }}>
        {nav.map((item) => {
          const active = isActive(item, path);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[12px] font-medium",
                  active ? "text-primary" : "text-muted",
                )}
              >
                <span className={cx("grid h-7 w-12 place-items-center rounded-full", active && "bg-primary-tint")}>
                  <Icon name={item.icon} size={20} />
                </span>
                <span className="truncate">{item.short ?? item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

const WIDTHS = {
  narrow: "max-w-xl",
  medium: "max-w-3xl",
  wide: "max-w-6xl",
} as const;

export function AppShell({
  role,
  width = "narrow",
  children,
}: {
  /** Fixed role for the page; leave out on pages both sides open (it follows the session). */
  role?: Role;
  width?: keyof typeof WIDTHS;
  children: ReactNode;
}) {
  const { state } = useSession();
  const sessionRole = state.kind === "ready" ? (state.user?.role ?? undefined) : undefined;
  const r = role ?? sessionRole;
  const nav = r === "eater" ? EATER_NAV : r === "vendor" ? VENDOR_NAV : [];

  return (
    <div className="flex flex-1 lg:min-h-dvh">
      <Sidebar nav={nav} role={r} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="lg:hidden" style={{ viewTransitionName: "app-topbar" }}>
          <AppHeader
            role={r}
            right={
              state.kind === "ready" && !state.user ? (
                <Link href="/signin" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-primary">
                  Sign in
                </Link>
              ) : (
                <AccountControl />
              )
            }
          />
        </div>
        <main className={cx("mx-auto flex w-full flex-1 flex-col px-5 pt-6 pb-12 lg:px-10 lg:pt-10", WIDTHS[width])}>
          {children}
        </main>
      </div>
      <TabBar nav={nav} />
    </div>
  );
}
