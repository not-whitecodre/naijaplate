import Link from "next/link";
import type { AroundMeVendor, MarketVendor } from "@/lib/contract";
import { Icon } from "@/components/icons";
import { ApproximateBadge, Badge, OpenBadge, SampleDataTag } from "@/components/ui/badge";
import { Price } from "@/components/ui/price";

/*
  A vendor on "Around me". No map, no pin: a landmark in words, an
  approximate walk, open or closed, and a few of today's dishes.
  `href` makes the whole card a link to the vendor.
*/
export function VendorCard({ vendor, href }: { vendor: AroundMeVendor | MarketVendor; href?: string }) {
  const market = "dishCount" in vendor ? vendor : null;
  const approximate = !vendor.landmark;
  const title = (
    <h3 className="text-lg leading-tight font-medium">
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
    <article className="relative flex flex-col gap-4 rounded-card border border-line bg-surface p-5 transition-colors has-[a:hover]:border-primary sm:p-6">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {title}
          <p className="mt-0.5 text-sm text-muted first-letter:uppercase">
            {[vendor.vendorType === "other" ? null : vendor.vendorType, vendor.areaName].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <OpenBadge open={vendor.openNow} />
          {vendor.isSample && <SampleDataTag />}
        </div>
      </header>

      <dl className="flex flex-col gap-2 text-sm">
        <div className="flex items-start gap-2">
          <dt className="sr-only">Landmark</dt>
          <Icon name="landmark" size={17} className="mt-px text-muted" />
          <dd>{vendor.landmark ?? `Somewhere in ${vendor.areaName}`}</dd>
        </div>
        {vendor.distanceLabel && (
          <div className="flex flex-wrap items-center gap-2">
            <dt className="sr-only">Distance</dt>
            <Icon name="walk" size={17} className="text-muted" />
            <dd>{vendor.distanceLabel}</dd>
            {approximate && <ApproximateBadge />}
          </div>
        )}
        {market?.openFrom && market.openTo && (
          <div className="flex items-center gap-2">
            <dt className="sr-only">Hours</dt>
            <Icon name="clock" size={17} className="text-muted" />
            <dd className="tabular-nums">
              {market.openFrom} to {market.openTo}
            </dd>
          </div>
        )}
        {market && (
          <div className="flex items-center gap-2">
            <dt className="sr-only">Dishes</dt>
            <Icon name="list" size={17} className="text-muted" />
            <dd>
              {market.dishCount === 0
                ? "No dishes listed yet"
                : `${market.availableCount} of ${market.dishCount} ${market.dishCount === 1 ? "dish" : "dishes"} available today`}
            </dd>
          </div>
        )}
      </dl>

      {vendor.dishes.length > 0 && (
        <ul className="flex flex-col gap-2.5 border-t border-line pt-4">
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
        <span className="flex items-center gap-1 self-end text-sm font-medium text-primary" aria-hidden>
          See menu
          <Icon name="chevron-right" size={16} />
        </span>
      )}
    </article>
  );
}
