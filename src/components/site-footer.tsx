import Link from "next/link";
import { Wordmark } from "@/components/brand";
import { CONTACT_HREF } from "@/components/site/contact";

import { SAMPLE_DATA_LINE, SampleDataTag } from "@/components/ui/badge";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/how-it-works", label: "How it works" },
      { href: "/for-eaters", label: "For eaters" },
      { href: "/for-vendors", label: "For vendors" },
      { href: "/for-suppliers", label: "For suppliers" },
      { href: "/market", label: "Market" },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: "/guide", label: "Balanced eating" },
      { href: "/about", label: "About" },
      { href: CONTACT_HREF, label: "Contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

// On every page: the site map and the honesty label.
export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-10 lg:px-10 lg:py-14">
        <div className="flex flex-col gap-10 md:flex-row md:justify-between">
          <div className="flex max-w-xs flex-col gap-3">
            <Wordmark />
            <p className="text-sm leading-relaxed text-muted">Balanced meals on your budget, from food vendors near you.</p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:gap-16">
            {COLUMNS.map((c) => (
              <nav key={c.title} aria-label={c.title} className="flex flex-col gap-1">
                <p className="mb-1 text-sm font-semibold">{c.title}</p>
                {c.links.map((l) =>
                  l.href.startsWith("mailto:") ? (
                    <a key={l.href} href={l.href} className="inline-flex min-h-11 items-center text-sm text-muted hover:text-ink">
                      {l.label}
                    </a>
                  ) : (
                    <Link key={l.href} href={l.href} className="inline-flex min-h-11 items-center text-sm text-muted hover:text-ink">
                      {l.label}
                    </Link>
                  ),
                )}
              </nav>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-3 border-t border-line pt-6 text-[13px] text-muted">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <SampleDataTag />
            <span>{SAMPLE_DATA_LINE}</span>
          </p>
          <p>General healthy-eating guidance, not medical advice. Built at the Kwara AI Summit 2.0 AI Hackathon, December 2026.</p>
        </div>
      </div>
    </footer>
  );
}
