import Link from "next/link";
import type { AroundMeVendor } from "@/lib/contract";
import { Icon } from "@/components/icons";
import { ApproximateBadge, Badge, OpenBadge } from "@/components/ui/badge";
import { Price } from "@/components/ui/price";

/*
  A vendor on "Around me". No map, no pin: a landmark in words, an
  approximate walk, open or closed, and a few of today's dishes.
  `href` makes the whole card a link to the vendor.
*/
export function VendorCard({ vendor, href }: { vendor: AroundMeVendor; href?: string }) {
  const approximate = !vendor.landmark;
  const title = (
    <h3 className="text-lg leading-tight font-semibold">
      {href ? (
        <Link href={href} className="after:absolute after:inset-0 after:rounded-card">
          {vendor.businessName}
        </Link>
      ) : (
        vendor.businessName
      )}
    </h3>
  );

  return (
    <article className="relative flex flex-col gap-3 rounded-card border border-line bg-surface p-4 transition-colors has-[a:hover]:border-primary sm:p-5">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {title}
          <p className="mt-0.5 text-sm text-muted first-letter:uppercase">
            {vendor.vendorType} · {vendor.areaName}
          </p>
        </div>
        <OpenBadge open={vendor.openNow} />
      </header>

      <dl className="flex flex-col gap-1.5 text-sm">
        <div className="flex items-start gap-2">
          <dt className="sr-only">Landmark</dt>
          <Icon name="landmark" size={17} className="mt-px text-muted" />
          <dd>{vendor.landmark ?? `Somewhere in ${vendor.areaName}`}</dd>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <dt className="sr-only">Distance</dt>
          <Icon name="walk" size={17} className="text-muted" />
          <dd>{vendor.distanceLabel}</dd>
          {approximate && <ApproximateBadge />}
        </div>
      </dl>

      {vendor.dishes.length > 0 && (
        <ul className="flex flex-col gap-1.5 border-t border-line pt-3">
          {vendor.dishes.map((d) => (
            <li key={d.menuItemId} className="flex items-baseline justify-between gap-3 text-sm">
              <span className={d.availableToday ? "" : "text-muted line-through"}>{d.name}</span>
              {d.availableToday ? (
                <Price amount={d.priceNgn} />
              ) : (
                <Badge tone="danger" icon="x">
                  Sold out
                </Badge>
              )}
            </li>
          ))}
        </ul>
      )}

      {href && (
        <span className="flex items-center gap-1 self-end text-sm font-semibold text-primary" aria-hidden>
          See menu
          <Icon name="chevron-right" size={16} />
        </span>
      )}
    </article>
  );
}
