import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site-footer";

/** Plain, readable layout for the privacy notice and the terms. */
export function LegalPage({ title, updated, intro, children }: { title: string; updated: string; intro: ReactNode; children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 px-5 pt-10 pb-20 lg:px-10 lg:pt-16">
        <div className="flex flex-col gap-4">
          <h1 className="text-[36px] leading-tight font-semibold lg:text-[44px]">{title}</h1>
          <p className="text-sm text-muted">Prototype. Last updated {updated}.</p>
          <p className="text-[17px] leading-relaxed text-muted">{intro}</p>
        </div>
        <div className="flex flex-col gap-10 text-[16px] leading-relaxed [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_section]:flex [&_section]:flex-col [&_section]:gap-3 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2">
          {children}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
