"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Wordmark } from "@/components/brand";
import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";
import { nextPathFor, useSession } from "@/components/session";

export const SITE_LINKS = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/for-eaters", label: "For eaters" },
  { href: "/for-vendors", label: "For vendors" },
  { href: "/for-suppliers", label: "For suppliers" },
  { href: "/guide", label: "Balanced eating" },
  { href: "/market", label: "Market" },
];

/** Header for the public site. `dark` sits on the navy hero. */
export function SiteHeader({ dark }: { dark?: boolean }) {
  const path = usePathname();
  const { state } = useSession();
  const user = state.kind === "ready" ? state.user : null;
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (dark) return;
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [dark]);

  const link = (active: boolean) =>
    cx(
      "inline-flex min-h-11 items-center rounded-lg px-2.5 text-[14px] font-medium whitespace-nowrap transition-colors xl:px-3 xl:text-[15px]",
      dark ? (active ? "text-white" : "text-white/75 hover:text-white") : active ? "text-primary" : "text-ink/75 hover:text-ink",
    );
  const cta = user
    ? { href: nextPathFor(user), label: "Open the app" }
    : { href: "/signup", label: "Get started" };

  return (
    <header
      style={{ viewTransitionName: "site-header" }}
      className={cx(
        "z-30",
        dark
          ? "relative text-white"
          : "sticky top-0 border-b bg-canvas/90 backdrop-blur transition-shadow duration-300 supports-[backdrop-filter]:bg-canvas/80",
        !dark && (scrolled ? "border-line shadow-[0_8px_24px_-16px_rgba(15,27,51,.35)]" : "border-line"),
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-5 lg:h-20 lg:px-10">
        <Link href="/" className="inline-flex min-h-11 items-center rounded-lg" aria-label="NaijaPlate home">
          <span className={cx(dark && "[&_span.text-primary]:text-[#9db4ff]")}>
            <Wordmark />
          </span>
        </Link>
        <nav aria-label="Site" className="hidden items-center gap-0.5 lg:flex xl:gap-1">
          {SITE_LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined} className={link(path === l.href)}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          {!user && (
            <Link href="/signin" className={cx(link(false), "hidden sm:inline-flex")}>
              Sign in
            </Link>
          )}
          <Link
            href={cta.href}
            className={cx(
              "hidden min-h-11 items-center gap-1.5 rounded-control px-4 text-[15px] font-medium whitespace-nowrap sm:inline-flex",
              dark ? "bg-white text-primary hover:bg-primary-tint" : "bg-primary text-white hover:bg-primary-strong",
            )}
          >
            {cta.label}
            <Icon name="arrow-right" size={18} />
          </Link>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen(!open)}
            className={cx("inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg lg:hidden", dark ? "text-white" : "text-ink")}
          >
            <span className="sr-only">{open ? "Close menu" : "Menu"}</span>
            <Icon name={open ? "x" : "list"} size={24} />
          </button>
        </div>
      </div>
      {open && (
        <div id="site-menu" className="absolute inset-x-0 top-full border-y border-line bg-surface text-ink shadow-lg lg:hidden">
          <nav aria-label="Site" className="mx-auto flex max-w-6xl flex-col px-3 py-3">
            {SITE_LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} aria-current={path === l.href ? "page" : undefined} className="flex min-h-12 items-center rounded-control px-3 text-base font-medium hover:bg-canvas aria-[current=page]:text-primary">
                {l.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t border-line px-2 pt-4">
              <Link href={cta.href} className="flex min-h-12 items-center whitespace-nowrap justify-center rounded-control bg-primary px-4 font-medium text-white">
                {cta.label}
              </Link>
              {!user && (
                <Link href="/signin?sample=1" className="flex min-h-12 items-center whitespace-nowrap justify-center rounded-control border border-line-strong px-4 font-medium text-primary">
                  Try a sample account
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
