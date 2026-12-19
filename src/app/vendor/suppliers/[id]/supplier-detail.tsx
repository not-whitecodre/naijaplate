"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { SessionUser, SupplierProfile } from "@/lib/contract";
import { AppShell } from "@/components/app-shell";
import { Icon } from "@/components/icons";
import { RequireSession } from "@/components/require-session";
import { isReadyVendor, readJson } from "@/components/session";
import { timeAgo } from "@/components/supplier/parts";
import { EnquirySheet } from "@/components/supplier/vendor-parts";
import { SampleDataTag } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { StateNotice } from "@/components/ui/notice";
import { Price } from "@/components/ui/price";
import { ListSkeleton, PageSkeleton } from "@/components/ui/skeleton";

function Detail({ id, user }: { id: string; user: SessionUser }) {
  const [load, setLoad] = useState<{ kind: "loading" } | { kind: "missing" } | { kind: "error" } | { kind: "ready"; s: SupplierProfile }>({
    kind: "loading",
  });
  const [ask, setAsk] = useState<{ item: { itemId: string; name: string } | null } | null>(null);
  const [sent, setSent] = useState<string[]>([]); // item ids (or "general") asked about during this visit

  async function fetchOne() {
    setLoad({ kind: "loading" });
    try {
      const s = await fetch(`/api/suppliers/${encodeURIComponent(id)}`, { cache: "no-store" }).then((r) => readJson<SupplierProfile>(r));
      setLoad({ kind: "ready", s });
    } catch (e) {
      setLoad({ kind: (e as { status?: number }).status === 404 ? "missing" : "error" });
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchOne();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const back = (
    <Link href="/vendor/suppliers" className="-ml-2 inline-flex h-11 items-center gap-1.5 self-start rounded-control px-2 text-sm font-medium text-primary hover:bg-primary-tint">
      <Icon name="arrow-left" size={16} />
      All suppliers
    </Link>
  );

  if (load.kind === "loading") {
    return (
      <PageSkeleton label="Loading the supplier">
        <ListSkeleton rows={4} thumb={false} label="" />
      </PageSkeleton>
    );
  }
  if (load.kind === "missing") {
    return (
      <StateNotice tone="neutral" icon="crate" title="We couldn't find this supplier" action={<ButtonLink href="/vendor/suppliers" variant="secondary">See all suppliers</ButtonLink>} />
    );
  }
  if (load.kind === "error") {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <StateNotice
          tone="danger"
          icon="offline"
          title="Couldn't load this supplier"
          live
          action={
            <Button variant="secondary" icon="refresh" onClick={() => void fetchOne()}>
              Try again
            </Button>
          }
        >
          Check your connection, then try again.
        </StateNotice>
      </div>
    );
  }

  const s = load.s;
  const locked = user.isSample; // sample vendors get 403 on send
  const askButton = (item: { itemId: string; name: string } | null, compact?: boolean) => {
    const key = item?.itemId ?? "general";
    const done = sent.includes(key);
    return (
      <Button
        variant={compact ? "secondary" : "primary"}
        icon={done ? "check" : "chat"}
        disabled={locked}
        onClick={() => setAsk({ item })}
        className={compact ? "h-11 shrink-0 px-3 text-sm lg:h-10" : undefined}
        aria-label={item ? `Ask about ${item.name}` : undefined}
      >
        {done ? "Asked" : compact ? "Ask" : "Ask about this"}
      </Button>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {back}
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-muted">
            {s.areaName}
            {s.landmark ? ` · near ${s.landmark}` : ""}
          </p>
          {s.isSample && <SampleDataTag />}
        </div>
        <h1 className="text-[30px] leading-tight font-semibold text-pretty">{s.businessName}</h1>
        {s.description && <p className="text-[15px] text-muted">{s.description}</p>}
      </header>

      {locked ? (
        <p className="flex items-start gap-2 rounded-control bg-warn-tint px-4 py-3 text-sm font-medium text-warn">
          <Icon name="info" size={18} className="mt-px shrink-0" />
          Sample accounts can&apos;t send enquiries.
        </p>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          {askButton(null)}
          <p className="text-[13px] text-muted">A short note. They answer Can supply or Can&apos;t supply.</p>
        </div>
      )}

      <section aria-labelledby="list-h" className="flex flex-col gap-3">
        <h2 id="list-h" className="text-xl font-medium">
          Price list
        </h2>
        {s.items.length === 0 ? (
          <p className="rounded-card border border-dashed border-line-strong px-4 py-4 text-[15px] text-muted">No items listed yet.</p>
        ) : (
          <ul className="np-stagger flex flex-col divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            {s.items.map((i) => (
              <li key={i.itemId} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className={i.inStock ? "font-medium break-words" : "font-medium break-words text-muted"}>{i.name}</p>
                  <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-muted">
                    <Price amount={i.priceNgn} className="text-sm text-ink" />
                    <span aria-hidden>·</span>
                    <span>{i.unit}</span>
                  </p>
                  <p className={i.inStock ? "text-[13px] font-medium text-ok" : "text-[13px] font-medium text-muted"}>
                    {i.inStock ? "In stock" : "Out of stock"} · updated {timeAgo(i.updatedAt)}
                  </p>
                </div>
                {!locked && askButton({ itemId: i.itemId, name: i.name }, true)}
              </li>
            ))}
          </ul>
        )}
        <p className="text-[13px] text-muted">Prices are as the supplier set them. NaijaPlate doesn&apos;t check them, and nothing is ordered or paid here.</p>
      </section>

      {ask && (
        <EnquirySheet
          supplierId={s.supplierId}
          supplierName={s.businessName}
          item={ask.item}
          onClose={() => setAsk(null)}
          onSent={() => {
            setSent((x) => [...x, ask.item?.itemId ?? "general"]);
            setAsk(null);
          }}
        />
      )}
    </div>
  );
}

function Frame() {
  const { id } = useParams<{ id: string }>();
  return (
    <RequireSession
      allow={isReadyVendor}
      fallback={
        <PageSkeleton label="Loading the supplier">
          <ListSkeleton rows={4} thumb={false} label="" />
        </PageSkeleton>
      }
    >
      {(user) => <Detail id={id} user={user} />}
    </RequireSession>
  );
}

export function SupplierFrame() {
  return (
    <AppShell role="vendor" width="narrow">
      <Frame />
    </AppShell>
  );
}
