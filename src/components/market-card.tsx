import Link from "next/link";
import type { MarketVendor } from "@/lib/contract";
import { Icon } from "@/components/icons";
import { OpenBadge, SampleDataTag } from "@/components/ui/badge";
import { formatNaira } from "@/components/ui/price";
import { VendorCover } from "@/components/vendor-photo";
import { hoursLabel, timeLabel } from "@/components/hours";

/** Photo-first vendor card for the market: cover, name, open now, area, three dishes. */
export function MarketCard({ vendor }: { vendor: MarketVendor }) {
  const dishes = [...vendor.dishes].sort((a, b) => Number(b.availableToday) - Number(a.availableToday)).slice(0, 3);
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface transition-[border-color,box-shadow] has-[a:hover]:border-primary/40 has-[a:hover]:shadow-[0_18px_40px_-28px_rgba(15,27,51,.5)]">
      <div className="relative">
        <VendorCover url={vendor.coverImageUrl} type={vendor.vendorType} seed={vendor.vendorId} name={vendor.businessName} className="aspect-[16/10] w-full" />
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <span className="rounded-full bg-surface/95 shadow-sm">
            <OpenBadge open={vendor.openNow} opensAt={vendor.openFrom ? timeLabel(vendor.openFrom) : null} />
          </span>
          {vendor.isSample && (
            <span className="rounded-full bg-surface/95 shadow-sm">
              <SampleDataTag />
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="flex flex-col gap-0.5">
          <h3 className="line-clamp-2 min-h-[2lh] text-lg leading-tight font-semibold">
            <Link href={`/vendors/${encodeURIComponent(vendor.vendorId)}`} className="after:absolute after:inset-0">
              {vendor.businessName}
            </Link>
          </h3>
          <p className="truncate text-sm text-muted first-letter:uppercase">
            {[vendor.vendorType === "other" ? null : vendor.vendorType, vendor.areaName, hoursLabel(vendor.openFrom, vendor.openTo)].filter(Boolean).join(" · ")}
          </p>
        </div>
        {dishes.length > 0 && (
          <ul className="flex flex-col gap-1.5 text-sm">
            {dishes.map((d) => (
              <li key={d.menuItemId} className="flex items-baseline justify-between gap-3">
                <span className={d.availableToday ? "truncate" : "truncate text-muted line-through"}>{d.name}</span>
                <span className={d.availableToday ? "shrink-0 font-medium tabular-nums" : "shrink-0 text-xs font-medium text-danger"}>
                  {d.availableToday ? formatNaira(d.priceNgn) : "Sold out"}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-auto flex items-center gap-1.5 pt-1 text-[13px] text-muted">
          <Icon name="list" size={15} />
          {vendor.dishCount === 0
            ? "No dishes listed yet"
            : `${vendor.availableCount} of ${vendor.dishCount} ${vendor.dishCount === 1 ? "dish" : "dishes"} available today`}
        </p>
      </div>
    </article>
  );
}
