"use client";

import { FilterChip as Filter } from "@/components/filter-chip";
import { useCallback, useEffect, useState } from "react";
import type { AroundMeVendor } from "@/lib/contract";
import { Icon } from "@/components/icons";
import { RequireSession } from "@/components/require-session";
import { readJson } from "@/components/session";
import { VendorCard } from "@/components/vendor-card";
import { Button, ButtonLink } from "@/components/ui/button";
import { StateNotice } from "@/components/ui/notice";
import { CardGridSkeleton, PageSkeleton } from "@/components/ui/skeleton";

/*
  Vendors near the eater, nearest first (the API's order). A list, never a
  map. Works with the model switched off: no agent call here.
*/

const PRICE_CAPS = [500, 1000] as const;

type Load = { kind: "loading" } | { kind: "error" } | { kind: "ready"; vendors: AroundMeVendor[] };

function List() {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [openOnly, setOpenOnly] = useState(false);
  const [cap, setCap] = useState<number | null>(null);

  const fetchVendors = useCallback(async () => {
    setLoad({ kind: "loading" });
    try {
      const vendors = await fetch("/api/around-me", { cache: "no-store" }).then((r) => readJson<AroundMeVendor[]>(r));
      setLoad({ kind: "ready", vendors });
    } catch {
      setLoad({ kind: "error" });
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchVendors();
  }, [fetchVendors]);

  if (load.kind === "loading") {
    return (
      <CardGridSkeleton grid="gap-4 md:grid-cols-2 xl:grid-cols-3" count={6} cover={false} label="Finding vendors near you" />
    );
  }

  if (load.kind === "error") {
    return (
      <StateNotice
        tone="danger"
        icon="offline"
        title="Couldn't load vendors"
        live
        action={<Button variant="secondary" icon="refresh" onClick={() => void fetchVendors()}>Try again</Button>}
      >
        Check your connection, then try again.
      </StateNotice>
    );
  }

  const shown = load.vendors.filter(
    (v) =>
      (!openOnly || v.openNow) &&
      (cap === null || v.dishes.some((d) => d.availableToday && d.priceNgn <= cap)),
  );

  return (
    <div className="flex flex-col gap-6">
      <div role="group" aria-label="Filters" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
        <Filter on={openOnly} onClick={() => setOpenOnly(!openOnly)}>
          Open now
        </Filter>
        {PRICE_CAPS.map((c) => (
          <Filter key={c} on={cap === c} onClick={() => setCap(cap === c ? null : c)}>
            Dishes up to ₦{c.toLocaleString("en-NG")}
          </Filter>
        ))}
      </div>

      <p className="text-sm text-muted" aria-live="polite">
        {shown.length === load.vendors.length
          ? `${shown.length} ${shown.length === 1 ? "vendor" : "vendors"} near you, nearest first`
          : `Showing ${shown.length} of ${load.vendors.length} vendors`}
      </p>

      {load.vendors.length === 0 && (
        <StateNotice
          tone="neutral"
          icon="store"
          title="No vendors near you yet"
          action={<ButtonLink href="/market" variant="secondary" iconAfter="arrow-right">See vendors in other areas</ButtonLink>}
        >
          As vendors in your area join, they will show up here.
        </StateNotice>
      )}

      {load.vendors.length > 0 && shown.length === 0 && (
        <StateNotice
          tone="neutral"
          icon="info"
          title="No vendors match these filters"
          action={
            <Button variant="secondary" onClick={() => { setOpenOnly(false); setCap(null); }}>
              Clear filters
            </Button>
          }
        />
      )}

      <h2 className="sr-only">Vendors near you</h2>
      <ul className="np-stagger grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((v) => (
          <li key={v.vendorId} className="flex [&>*]:flex-1">
            <VendorCard vendor={v} href={`/vendors/${encodeURIComponent(v.vendorId)}`} />
          </li>
        ))}
      </ul>

      <p className="flex items-start gap-2 text-[13px] leading-snug text-muted">
        <Icon name="info" size={16} className="mt-px" />
        Walking times are rough estimates between areas, not directions.
      </p>
    </div>
  );
}

export function AroundMeView() {
  return (
    <RequireSession
      allow={(u) => u.role === "eater" && !u.needsOnboarding}
      fallback={
        <PageSkeleton label="Finding vendors near you">
          <CardGridSkeleton grid="gap-4 md:grid-cols-2 xl:grid-cols-3" count={6} cover={false} label="" />
        </PageSkeleton>
      }
    >
      {() => (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-[30px] leading-tight font-semibold">Around me</h1>
          </div>
          <List />
        </div>
      )}
    </RequireSession>
  );
}
