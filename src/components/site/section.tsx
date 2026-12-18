import type { ReactNode } from "react";
import { cx } from "@/components/cx";
import { Reveals } from "@/components/site/reveals";
import { SiteFooter } from "@/components/site-footer";

/** "01 / How it works" style label. */
export function SectionLabel({ n, children, dark }: { n: string; children: ReactNode; dark?: boolean }) {
  return (
    <p className={cx("flex items-center gap-2 font-display text-[13px] font-semibold tracking-[0.14em] uppercase", dark ? "text-[#9db4ff]" : "text-primary")}>
      <span className="tabular-nums">{n}</span>
      <span aria-hidden className={cx("np-rule h-px w-6", dark ? "bg-white/40" : "bg-primary/40")} />
      <span>{children}</span>
    </p>
  );
}

export function SectionHead({ n, label, title, intro, dark, center }: { n: string; label: string; title: ReactNode; intro?: ReactNode; dark?: boolean; center?: boolean }) {
  return (
    <div data-reveal className={cx("flex max-w-2xl flex-col gap-3", center && "mx-auto items-center text-center")}>
      <SectionLabel n={n} dark={dark}>
        {label}
      </SectionLabel>
      <h2 className={cx("text-[28px] leading-[1.15] font-semibold lg:text-[40px]", dark && "text-white")}>{title}</h2>
      {intro && <p className={cx("text-[17px] leading-relaxed", dark ? "text-white/75" : "text-muted")}>{intro}</p>}
    </div>
  );
}

/** The small line under a fact: who said it, with a link. */
export function Source({ children, href, dark }: { children: ReactNode; href: string; dark?: boolean }) {
  return (
    <p className={cx("text-[13px] leading-snug", dark ? "text-white/60" : "text-muted")}>
      Source:{" "}
      <a href={href} target="_blank" rel="noreferrer" className={cx("underline underline-offset-2", dark ? "hover:text-white" : "hover:text-ink")}>
        {children}
      </a>
    </p>
  );
}

/** Page wrapper for the public pages. */
export function SitePage({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <>
      <main className={cx("mx-auto flex w-full max-w-6xl flex-1 flex-col gap-20 px-5 pt-10 pb-20 lg:gap-28 lg:px-10 lg:pt-16", className)}>
        {children}
        <Reveals />
      </main>
      <SiteFooter />
    </>
  );
}

export const SOURCES = {
  wfp: {
    href: "https://docs.wfp.org/api/documents/WFP-0000146120/download",
    label: "WFP, Fill the Nutrient Gap, Nigeria, executive summary, July 2022",
  },
  fao: {
    href: "https://www.fao.org/nutrition/education/dietary-guidelines/regions/nigeria/en/",
    label: "FAO, Food-based dietary guidelines, Nigeria",
  },
};

/** Top of a public page: label, title, intro, calls to action, and a visual. */
export function PageHero({
  label,
  title,
  intro,
  actions,
  visual,
}: {
  label: string;
  title: ReactNode;
  intro: ReactNode;
  actions?: ReactNode;
  visual?: ReactNode;
}) {
  return (
    <section className={cx("grid gap-10", !!visual && "lg:grid-cols-2 lg:items-center lg:gap-16")}>
      <div className="flex flex-col gap-6">
        <p className="font-display text-[13px] font-semibold tracking-[0.14em] text-primary uppercase">{label}</p>
        <h1 className="text-[36px] leading-[1.08] font-semibold lg:text-[52px]">{title}</h1>
        <p className="max-w-xl text-[17px] leading-relaxed text-muted lg:text-[19px]">{intro}</p>
        {actions && <div className="flex flex-col gap-3 min-[420px]:flex-row">{actions}</div>}
      </div>
      {visual}
    </section>
  );
}

/** A small phone frame for illustrated screens (decorative). */
export function MockScreen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div aria-hidden className={cx("w-[220px] max-w-full shrink-0 rounded-[32px] bg-ink p-2", className)}>
      <div className="flex min-h-[300px] flex-col gap-2.5 overflow-hidden rounded-[25px] bg-canvas px-3.5 pt-5 pb-4 text-ink">
        <div className="mx-auto mb-1 h-1 w-10 rounded-full bg-ink/15" />
        {children}
      </div>
    </div>
  );
}
