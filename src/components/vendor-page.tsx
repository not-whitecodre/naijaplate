import type { ReactNode } from "react";
import { SampleBadge } from "@/components/ui/badge";

/** Heading block for the seller dashboard pages. */
export function VendorPageHead({
  title,
  intro,
  shop,
  sample,
  action,
}: {
  title: string;
  intro?: ReactNode;
  shop?: string;
  sample?: boolean;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-2">
        {(shop || sample) && (
          <div className="flex flex-wrap items-center gap-2">
            {shop && <p className="text-sm text-muted">{shop}</p>}
            {sample && <SampleBadge />}
          </div>
        )}
        <h1 className="text-[30px] leading-tight font-semibold">{title}</h1>
        {intro && <p className="max-w-prose text-[15px] leading-relaxed text-muted">{intro}</p>}
      </div>
      {action}
    </div>
  );
}

/** The sentence a sample vendor sees beside controls that are switched off. */
export function SampleLocked() {
  return (
    <p className="flex items-start gap-2 rounded-control bg-warn-tint px-4 py-3 text-sm font-medium text-warn">
      <span aria-hidden>●</span>
      Sample accounts can&apos;t be changed. The sold-out switches still work.
    </p>
  );
}
