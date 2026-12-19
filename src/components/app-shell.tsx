"use client";

import { useSupplierAnswerDot } from "@/components/supplier/answer-dot";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import type { Role } from "@/lib/contract";
import { AccountCard, AccountMenu } from "@/components/account-control";
import { QuietFooter } from "@/components/quiet-footer";
import { RailLabel, RailTip } from "@/components/rail-label";
import { AppHeader, BrandMark, Wordmark } from "@/components/brand";
import { cx } from "@/components/cx";
import { Icon, type IconName } from "@/components/icons";
import { useSession } from "@/components/session";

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
  { href: "/vendor", label: "Overview", icon: "grid", match: (p) => p === "/vendor" },
  { href: "/vendor/menu", label: "Menu", icon: "list" },
  { href: "/vendor/questions", label: "Questions", icon: "chat" },
  { href: "/vendor/shop", label: "Shop details", short: "Shop", icon: "store" },
  { href: "/vendor/suppliers", label: "Suppliers", icon: "crate" },
];

export const SUPPLIER_NAV: NavItem[] = [
  { href: "/supplier", label: "Price list", short: "Prices", icon: "list", match: (p) => p === "/supplier" },
  { href: "/supplier/enquiries", label: "Enquiries", icon: "chat" },
];

// Inside the Android app the tab bar replaces the phone header's account menu, so Account takes the last tab.
const ACCOUNT_TAB: NavItem = { href: "/account", label: "Account", icon: "user" };
const EATER_APP_NAV: NavItem[] = [
  { ...EATER_NAV[0], short: "Plan" },
  EATER_NAV[1],
  EATER_NAV[2],
  ACCOUNT_TAB,
];
const VENDOR_APP_NAV: NavItem[] = [VENDOR_NAV[0], VENDOR_NAV[1], VENDOR_NAV[3], ACCOUNT_TAB];
const SUPPLIER_APP_NAV: NavItem[] = [...SUPPLIER_NAV, ACCOUNT_TAB];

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
      className="group relative flex min-h-11 items-center gap-3 rounded-control px-3 text-[15px] font-medium text-primary hover:bg-primary-tint rail:justify-center rail:px-0 app:hidden"
    >
      <Icon name="download" className="shrink-0" />
      <RailLabel>Install app</RailLabel>
    </button>
  );
}

/** Collapse to an icon rail; the choice is kept in localStorage and applied before paint (see layout). */
function RailToggle() {
  const [rail, setRail] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setRail(document.documentElement.hasAttribute("data-rail")), []);
  function toggle() {
    const next = !rail;
    setRail(next);
    if (next) document.documentElement.dataset.rail = "";
    else delete document.documentElement.dataset.rail;
    try {
      localStorage.setItem("np-rail", next ? "1" : "0");
    } catch {}
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-expanded={!rail}
      aria-label={rail ? "Expand sidebar" : "Collapse sidebar"}
      className="grid size-11 shrink-0 place-items-center rounded-control text-muted hover:bg-canvas hover:text-ink"
    >
      <Icon name={rail ? "chevron-right" : "chevron-left"} size={20} />
      {rail && <RailTip label="Expand sidebar" />}
    </button>
  );
}

const GROUPS: Record<"eater" | "vendor" | "supplier", { title: string; icon: IconName; tone: string }> = {
  eater: { title: "Your meals", icon: "plate", tone: "bg-primary-tint text-primary" },
  vendor: { title: "Your shop", icon: "store", tone: "bg-warn-tint text-warn" },
  supplier: { title: "Your supplies", icon: "crate", tone: "bg-ok-tint text-ok" },
};

function Sidebar({ nav, role, dotHref }: { nav: NavItem[]; role?: Role; dotHref?: string | null }) {
  const path = usePathname();
  const { state } = useSession();
  const user = state.kind === "ready" ? state.user : null;
  const group = role === "eater" || role === "vendor" || role === "supplier" ? GROUPS[role] : null;
  return (
    <aside
      style={{ viewTransitionName: "app-sidebar" }}
      className="sticky top-0 hidden h-svh w-72 shrink-0 flex-col overflow-x-hidden gap-5 border-r border-line bg-surface px-4 pt-5 pb-6 transition-[width,padding] duration-200 motion-reduce:transition-none lg:flex rail:w-[72px] rail:px-3"
    >
      <div className="flex items-center justify-between gap-2 rail:flex-col">
        <Link href="/" className="inline-flex min-h-11 items-center rounded-lg px-1 rail:px-0" aria-label="NaijaPlate home">
          <span className="rail:hidden">
            <Wordmark />
          </span>
          <span className="hidden rail:inline">
            <BrandMark size={36} />
          </span>
        </Link>
        <RailToggle />
      </div>
      {nav.length > 0 && (
        <nav aria-label="Main" className="-mx-1 flex min-h-0 flex-1 flex-col gap-1 overflow-x-hidden overflow-y-auto px-1">
          {group && (
            <p className="mb-1 flex items-center gap-2.5 px-3 text-[12px] font-semibold tracking-wide text-muted uppercase rail:justify-center rail:px-0">
              <span className={cx("grid size-7 shrink-0 place-items-center rounded-full", group.tone)}>
                <Icon name={group.icon} size={16} />
              </span>
              <span className="rail:sr-only">{group.title}</span>
            </p>
          )}
          {nav.map((item) => {
            const active = isActive(item, path);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "group relative flex min-h-11 items-center gap-3 rounded-control px-3 text-[15px] font-medium whitespace-nowrap rail:justify-center rail:px-0",
                  active ? "bg-primary-tint text-primary" : "text-ink/80 hover:bg-canvas hover:text-ink",
                )}
              >
                <span className="relative shrink-0">
                  <Icon name={item.icon} />
                  {dotHref === item.href && <NewDot />}
                </span>
                <RailLabel>{item.label}</RailLabel>
              </Link>
            );
          })}
        </nav>
      )}
      {nav.length === 0 && <div className="flex-1" />}
      <div className="flex shrink-0 flex-col gap-2">
        <InstallButton />
        {state.kind === "ready" && !user && (
          <Link
            href="/signin"
            className="group relative flex min-h-11 items-center justify-center gap-2 rounded-control bg-primary px-4 text-[15px] font-medium whitespace-nowrap text-white hover:bg-primary-strong rail:px-0"
          >
            <Icon name="user" size={18} className="hidden shrink-0 rail:block" />
            <RailLabel>Sign in</RailLabel>
          </Link>
        )}
        <AccountCard />
      </div>
    </aside>
  );
}

/** "Something new here": a small dot on a nav icon, also read out. */
function NewDot() {
  return (
    <span className="absolute -top-0.5 -right-1 size-2.5 rounded-full border-2 border-surface bg-ok">
      <span className="sr-only">New</span>
    </span>
  );
}

function TabList({ nav, path, app, dotHref }: { nav: NavItem[]; path: string; app?: boolean; dotHref?: string | null }) {
  return (
    <ul
      className={cx("mx-auto max-w-xl", app ? "hidden app:grid" : "grid app:hidden")}
      style={{ gridTemplateColumns: `repeat(${nav.length}, minmax(0, 1fr))` }}
    >
      {nav.map((item) => {
        const active = isActive(item, path);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cx(
                "flex flex-col items-center justify-center gap-1 px-1 text-[12px] font-medium",
                app ? "min-h-14 gap-0.5" : "min-h-16",
                active ? "text-primary" : "text-muted",
              )}
            >
              <span className={cx("relative grid h-7 w-12 place-items-center rounded-full", active && "bg-primary-tint")}>
                <Icon name={item.icon} size={20} />
                {dotHref === item.href && <NewDot />}
              </span>
              <span className="truncate">{item.short ?? item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function TabBar({ nav, appNav, dotHref }: { nav: NavItem[]; appNav: NavItem[]; dotHref?: string | null }) {
  const path = usePathname();
  if (nav.length === 0) return null;
  return (
    <nav
      aria-label="Main"
      data-tabbar
      style={{ viewTransitionName: "app-tabbar" }}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <TabList nav={nav} path={path} dotHref={dotHref} />
      <TabList nav={appNav} path={path} app dotHref={dotHref} />
    </nav>
  );
}

const WIDTHS = {
  narrow: "max-w-xl",
  medium: "max-w-3xl",
  store: "max-w-5xl",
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
  const answerDot = useSupplierAnswerDot(r === "vendor");
  const dotHref = answerDot ? "/vendor/suppliers" : null;
  const nav = r === "eater" ? EATER_NAV : r === "vendor" ? VENDOR_NAV : r === "supplier" ? SUPPLIER_NAV : [];

  return (
    <div className="flex flex-1 lg:min-h-dvh">
      <Sidebar nav={nav} role={r} dotHref={dotHref} />
      <div className="flex min-w-0 flex-1 flex-col">
        {/* view-transition-name makes this wrapper its own stacking layer, so the wrapper itself carries the
            sticky position and the z-index; otherwise page content (the Ask button) paints over the account menu. */}
        <div className="sticky top-0 z-30 lg:hidden" style={{ viewTransitionName: "app-topbar" }}>
          <AppHeader
            role={r}
            right={
              state.kind === "ready" && !state.user ? (
                <Link href="/signin" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-primary">
                  Sign in
                </Link>
              ) : (
                <span className="app:hidden">
                  <AccountMenu />
                </span>
              )
            }
          />
        </div>
        <main className={cx("mx-auto flex w-full flex-1 flex-col px-5 pt-6 pb-12 lg:px-10 lg:pt-10", WIDTHS[width])}>
          {children}
        </main>
        <QuietFooter sample={state.kind === "ready" && !!state.user?.isSample} className={WIDTHS[width]} />
      </div>
      <TabBar nav={nav} dotHref={dotHref} appNav={r === "eater" ? EATER_APP_NAV : r === "vendor" ? VENDOR_APP_NAV : r === "supplier" ? SUPPLIER_APP_NAV : []} />
    </div>
  );
}
