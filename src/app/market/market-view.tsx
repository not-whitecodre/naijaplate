"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Area, MarketVendor } from "@/lib/contract";
import { FilterChip } from "@/components/filter-chip";
import { Icon } from "@/components/icons";
import { readJson, useSession } from "@/components/session";
import { Button, ButtonLink } from "@/components/ui/button";
import { StateNotice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { VendorCard } from "@/components/vendor-card";
import { Reveals } from "@/components/site/reveals";

/*
  The public market: every food vendor and what they have today.
  No sign-in, no ratings or reviews. Seeded vendors carry "Sample data".
*/

type Load = { kind: "loading" } | { kind: "error" } | { kind: "ready"; vendors: MarketVendor[] };

export function MarketView() {
  const { state } = useSession();
  const signedOut = state.kind === "ready" && !state.user;
  const [areas, setAreas] = useState<Area[]>([]);
  const [areaId, setAreaId] = useState<string | null>(null);
  const [openOnly, setOpenOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [load, setLoad] = useState<Load>({ kind: "loading" });

  useEffect(() => {
    fetch("/api/areas")
      .then((r) => readJson<Area[]>(r))
      .then(setAreas)
      .catch(() => setAreas([]));
  }, []);

  const fetchVendors = useCallback(async () => {
    setLoad({ kind: "loading" });
    try {
      const qs = areaId ? `?areaId=${encodeURIComponent(areaId)}` : "";
      const vendors = await fetch(`/api/market${qs}`, { cache: "no-store" }).then((r) => readJson<MarketVendor[]>(r));
      setLoad({ kind: "ready", vendors });
    } catch {
      setLoad({ kind: "error" });
    }
  }, [areaId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchVendors();
  }, [fetchVendors]);

  const q = query.trim().toLowerCase();
  const shown = useMemo(() => {
    if (load.kind !== "ready") return [];
    return load.vendors.filter(
      (v) =>
        (!openOnly || v.openNow) &&
        (!q || v.businessName.toLowerCase().includes(q) || v.vendorType.toLowerCase().includes(q) || v.dishes.some((d) => d.name.toLowerCase().includes(q))),
    );
  }, [load, openOnly, q]);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-[30px] leading-tight font-semibold">Market</h1>
          <p className="max-w-prose text-[15px] leading-relaxed text-muted">
            Food vendors around Ilorin and what they have today. Open any of them to see the full menu and prices.
          </p>
        </div>
        {signedOut && (
          <ButtonLink href="/signin" iconAfter="arrow-right" className="self-start lg:self-auto">
            Plan my meals from these
          </ButtonLink>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <label className="relative block">
          <span className="sr-only">Search vendors or dishes</span>
          <Icon name="search" size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a dish or vendor, like amala"
            className="min-h-13 w-full rounded-control border border-line-strong bg-surface pr-4 pl-11 text-base placeholder:text-muted/70 focus:border-primary focus:outline-none focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-primary/30 lg:max-w-md"
          />
        </label>
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="Filters">
          <FilterChip on={openOnly} onClick={() => setOpenOnly(!openOnly)}>
            Open now
          </FilterChip>
          <FilterChip on={areaId === null} onClick={() => setAreaId(null)}>
            All areas
          </FilterChip>
          {areas.map((a) => (
            <FilterChip key={a.areaId} on={areaId === a.areaId} onClick={() => setAreaId(areaId === a.areaId ? null : a.areaId)}>
              {a.name}
            </FilterChip>
          ))}
        </div>
      </div>

      {load.kind === "loading" && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-hidden>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-64 rounded-card" />
          ))}
        </div>
      )}
      {load.kind === "error" && (
        <StateNotice
          tone="danger"
          icon="offline"
          title="Couldn't load the market"
          live
          action={<Button variant="secondary" icon="refresh" onClick={() => void fetchVendors()}>Try again</Button>}
        >
          Check your connection, then try again.
        </StateNotice>
      )}

      {load.kind === "ready" && (
        <>
          <p className="text-sm text-muted" aria-live="polite">
            {shown.length === load.vendors.length
              ? `${shown.length} ${shown.length === 1 ? "vendor" : "vendors"}, open ones first`
              : `Showing ${shown.length} of ${load.vendors.length} vendors`}
          </p>
          {load.vendors.length === 0 && (
            <StateNotice tone="neutral" icon="store" title="No vendors here yet">
              As vendors in this area join, they will show up here.
            </StateNotice>
          )}
          {load.vendors.length > 0 && shown.length === 0 && (
            <StateNotice
              tone="neutral"
              icon="info"
              title="Nothing matches"
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setQuery("");
                    setOpenOnly(false);
                  }}
                >
                  Clear search
                </Button>
              }
            />
          )}
          <h2 className="sr-only">Vendors</h2>
          <ul data-stagger className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {shown.map((v) => (
              <li key={v.vendorId} className="flex [&>*]:flex-1">
                <VendorCard vendor={v} href={`/vendors/${encodeURIComponent(v.vendorId)}`} />
              </li>
            ))}
          </ul>
          <Reveals />
        </>
      )}
    </div>
  );
}
