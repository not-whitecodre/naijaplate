"use client";

import { Select } from "@/components/ui/select";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Area, MarketVendor } from "@/lib/contract";
import { AppShell } from "@/components/app-shell";
import { FilterChip } from "@/components/filter-chip";
import { Icon } from "@/components/icons";
import { MarketCard } from "@/components/market-card";
import { PublicTopBar } from "@/components/public-top-bar";
import { QuietFooter } from "@/components/quiet-footer";
import { readJson, useSession } from "@/components/session";
import { Button } from "@/components/ui/button";
import { StateNotice } from "@/components/ui/notice";
import { CardGridSkeleton } from "@/components/ui/skeleton";

/*
  The market. Signed-out visitors (and vendors) get the public storefront:
  a clean top bar with search and area, then an image-led card grid.
  Signed-in eaters get the same grid inside the app shell.
  No ratings or reviews. Seeded vendors carry "Sample data".
*/

type Load = { kind: "loading" } | { kind: "error" } | { kind: "ready"; vendors: MarketVendor[] };

function useMarket() {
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
      setLoad({ kind: "ready", vendors: await fetch(`/api/market${qs}`, { cache: "no-store" }).then((r) => readJson<MarketVendor[]>(r)) });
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

  return { areas, areaId, setAreaId, openOnly, setOpenOnly, query, setQuery, load, shown, fetchVendors };
}
type Market = ReturnType<typeof useMarket>;

function SearchBox({ m, big }: { m: Market; big?: boolean }) {
  return (
    <form role="search" noValidate onSubmit={(e) => e.preventDefault()} className="flex w-full items-stretch rounded-control border border-line-strong bg-surface focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/20">
      <label className="relative flex min-w-0 flex-1 items-center">
        <span className="sr-only">Search a dish or vendor</span>
        <Icon name="search" size={18} className="pointer-events-none absolute left-4 text-muted" />
        <input
          type="search"
          value={m.query}
          onChange={(e) => m.setQuery(e.target.value)}
          placeholder="Search a dish or vendor, like amala"
          className={`w-full min-w-0 bg-transparent pr-3 pl-11 text-base placeholder:text-muted/70 focus:outline-none ${big ? "min-h-13" : "min-h-12"}`}
        />
      </label>
      <Select
        label="Area"
        hideLabel
        size="sm"
        value={m.areaId ?? ""}
        options={[{ value: "", label: "All areas" }, ...m.areas.map((a) => ({ value: a.areaId, label: a.name }))]}
        onChange={(v) => m.setAreaId(v || null)}
        className="w-[9.5rem] shrink-0 gap-0 border-l border-line"
        buttonClassName="h-full min-h-12 rounded-none border-0 font-medium hover:bg-canvas"
      />
    </form>
  );
}

function Results({ m }: { m: Market }) {
  const { load, shown } = m;
  return (
    <>
      {load.kind === "loading" && (
        <CardGridSkeleton grid="gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" count={8} label="Loading the market" />
      )}
      {load.kind === "error" && (
        <StateNotice
          tone="danger"
          icon="offline"
          title="Couldn't load the market"
          live
          action={<Button variant="secondary" icon="refresh" onClick={() => void m.fetchVendors()}>Try again</Button>}
        >
          Check your connection, then try again.
        </StateNotice>
      )}
      {load.kind === "ready" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted" aria-live="polite">
              {shown.length === load.vendors.length
                ? `${shown.length} ${shown.length === 1 ? "vendor" : "vendors"}, open ones first`
                : `Showing ${shown.length} of ${load.vendors.length} vendors`}
            </p>
            <FilterChip on={m.openOnly} onClick={() => m.setOpenOnly(!m.openOnly)}>
              Open now
            </FilterChip>
          </div>
          {load.vendors.length === 0 && (
            <StateNotice
              tone="neutral"
              icon="store"
              title="No vendors here yet"
              action={
                m.areaId ? (
                  <Button variant="secondary" onClick={() => m.setAreaId(null)}>
                    Show all areas
                  </Button>
                ) : undefined
              }
            >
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
                    m.setQuery("");
                    m.setOpenOnly(false);
                  }}
                >
                  Clear search
                </Button>
              }
            />
          )}
          <h2 className="sr-only">Vendors</h2>
          <ul className="np-stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {shown.map((v) => (
              <li key={v.vendorId}>
                <MarketCard vendor={v} />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function PublicMarket() {
  const m = useMarket();
  return (
    <>
      <PublicTopBar search={<SearchBox m={m} />} />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-5 pt-8 pb-16 lg:px-10 lg:pt-12">
        <div className="flex flex-col gap-2">
          <h1 className="text-[30px] leading-tight font-semibold lg:text-[40px]">Food near you, today</h1>
          <p className="max-w-2xl text-[16px] leading-relaxed text-muted">Food vendors around Ilorin, their menus and today&apos;s prices. No sign-in needed.</p>
        </div>
        <Results m={m} />
      </main>
      <QuietFooter className="max-w-7xl" />
    </>
  );
}

function AppMarket() {
  const m = useMarket();
  return (
    <AppShell width="wide">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-[30px] leading-tight font-semibold">Market</h1>
          <p className="max-w-prose text-[15px] leading-relaxed text-muted">Every vendor around Ilorin and what they have today.</p>
        </div>
        <div className="lg:max-w-2xl">
          <SearchBox m={m} big />
        </div>
        <Results m={m} />
      </div>
    </AppShell>
  );
}

/** Signed-in eaters see the market inside the app; everyone else gets the public storefront. */
export function MarketFrame() {
  const { state } = useSession();
  const inApp = state.kind === "ready" && state.user?.role === "eater" && !state.user.needsOnboarding;
  return inApp ? <AppMarket /> : <PublicMarket />;
}
