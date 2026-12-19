"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Enquiry, SupplierListEntry } from "@/lib/contract";
import { Icon } from "@/components/icons";
import { RequireSession } from "@/components/require-session";
import { isReadyVendor, readJson } from "@/components/session";
import { MyEnquiries } from "@/components/supplier/vendor-parts";
import { markEnquiriesSeen } from "@/components/supplier/answer-dot";
import { SampleDataTag } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StateNotice } from "@/components/ui/notice";
import { CardGridSkeleton, PageSkeleton } from "@/components/ui/skeleton";

function Entry({ s, searching }: { s: SupplierListEntry; searching: boolean }) {
  return (
    <li>
      <Link href={`/vendor/suppliers/${s.supplierId}`} className="flex h-full flex-col gap-2 rounded-card border border-line bg-surface p-4 hover:border-primary">
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 font-medium break-words">{s.businessName}</p>
          {s.isSample && <SampleDataTag />}
        </div>
        <p className="flex items-center gap-1.5 text-sm text-muted">
          <Icon name="pin" size={15} className="shrink-0" />
          <span className="truncate">
            {s.areaName} · {s.distanceLabel}
          </span>
        </p>
        {s.description && <p className="line-clamp-2 text-sm text-muted">{s.description}</p>}
        <p className="text-sm font-medium">
          {s.itemCount === 0 ? "No items listed yet" : `${s.inStockCount} of ${s.itemCount} in stock`}
        </p>
        {searching && s.matchingItems.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {s.matchingItems.slice(0, 6).map((m) => (
              <span key={m} className="inline-flex h-7 items-center rounded-full bg-primary-tint px-2.5 text-[12px] font-medium text-primary">
                {m}
              </span>
            ))}
          </div>
        )}
      </Link>
    </li>
  );
}

const GRID = "gap-3 sm:grid-cols-2";

function Suppliers() {
  const [q, setQ] = useState("");
  const [list, setList] = useState<SupplierListEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [mine, setMine] = useState<Enquiry[] | null>(null);
  const [mineFailed, setMineFailed] = useState(false);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    const ctl = new AbortController();
    const t = setTimeout(
      () => {
        fetch(`/api/suppliers${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`, { cache: "no-store", signal: ctl.signal })
          .then((r) => readJson<SupplierListEntry[]>(r))
          .then((l) => {
            setList(l);
            setFailed(false);
          })
          .catch((e) => {
            if ((e as Error).name !== "AbortError") setFailed(true);
          });
      },
      q ? 300 : 0,
    );
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [q, tries]);

  // Opening Suppliers clears the "new answer" dot.
  useEffect(() => markEnquiriesSeen(), []);

  useEffect(() => {
    fetch("/api/vendor/enquiries", { cache: "no-store" })
      .then((r) => readJson<Enquiry[]>(r))
      .then(setMine)
      .catch(() => setMineFailed(true));
  }, []);

  const searching = q.trim().length > 0;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-[30px] leading-tight font-semibold">Suppliers near you</h1>
        <p className="text-[15px] text-muted">Market sellers of rice, tomatoes, pepper, oil and more, with their own prices. Ask them about an item; they answer here.</p>
      </header>

      <label className="relative block">
        <span className="sr-only">Search suppliers or items</span>
        <Icon name="search" size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search rice, pepper, a supplier…"
          autoComplete="off"
          enterKeyHint="search"
          className="h-12 w-full rounded-control border border-line-strong bg-surface pr-3 pl-10 text-base placeholder:text-muted/70 focus:border-primary focus:outline-none"
        />
      </label>

      {failed ? (
        <StateNotice
          tone="danger"
          icon="offline"
          title="Couldn't load suppliers"
          live
          action={
            <Button variant="secondary" icon="refresh" onClick={() => setTries((n) => n + 1)}>
              Try again
            </Button>
          }
        >
          Check your connection, then try again.
        </StateNotice>
      ) : !list ? (
        <CardGridSkeleton grid={GRID} count={4} cover={false} label="Loading suppliers" />
      ) : list.length === 0 ? (
        <StateNotice tone="neutral" icon="crate" title={searching ? `No supplier lists “${q.trim()}”` : "No suppliers yet in your area"}>
          {searching ? "Try another word, like rice or oil." : "Check again soon."}
        </StateNotice>
      ) : (
        <ul className={`np-stagger grid ${GRID}`}>
          {list.map((s) => (
            <Entry key={s.supplierId} s={s} searching={searching} />
          ))}
        </ul>
      )}

      <MyEnquiries list={mine} failed={mineFailed} />
    </div>
  );
}

export function SuppliersView() {
  return (
    <RequireSession
      allow={isReadyVendor}
      fallback={
        <PageSkeleton label="Loading suppliers">
          <CardGridSkeleton grid={GRID} count={4} cover={false} label="" />
        </PageSkeleton>
      }
    >
      {() => <Suppliers />}
    </RequireSession>
  );
}
