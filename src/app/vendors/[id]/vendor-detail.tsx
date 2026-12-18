"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import type { VendorDetail } from "@/lib/contract";
import { FoodGroupTags } from "@/components/food-groups";
import { Icon } from "@/components/icons";
import { SLOTS } from "@/components/plan";
import { RequireSession } from "@/components/require-session";
import { readJson } from "@/components/session";
import { ApproximateBadge, Badge, OpenBadge, SampleDataTag } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AllergenNote, StateNotice } from "@/components/ui/notice";
import { Price } from "@/components/ui/price";
import { LoadingCard } from "@/components/ui/skeleton";

type Load = { kind: "loading" } | { kind: "missing" } | { kind: "error" } | { kind: "ready"; vendor: VendorDetail };

function Detail({ id }: { id: string }) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });

  const fetchVendor = useCallback(async () => {
    setLoad({ kind: "loading" });
    try {
      const vendor = await fetch(`/api/vendors/${encodeURIComponent(id)}`, { cache: "no-store" }).then((r) =>
        readJson<VendorDetail>(r),
      );
      setLoad({ kind: "ready", vendor });
    } catch (err) {
      setLoad((err as { status?: number }).status === 404 ? { kind: "missing" } : { kind: "error" });
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchVendor();
  }, [fetchVendor]);

  if (load.kind === "loading") return <LoadingCard label="Loading the menu" />;
  if (load.kind === "missing") {
    return (
      <StateNotice tone="neutral" icon="store" title="We couldn't find this vendor" action={<ButtonLink href="/around-me" variant="secondary">Back to Around me</ButtonLink>} />
    );
  }
  if (load.kind === "error") {
    return (
      <StateNotice
        tone="danger"
        icon="offline"
        title="Couldn't load this vendor"
        live
        action={<Button variant="secondary" icon="refresh" onClick={() => void fetchVendor()}>Try again</Button>}
      >
        Check your connection, then try again.
      </StateNotice>
    );
  }

  const v = load.vendor;
  const available = v.menu.filter((m) => m.availableToday);
  const soldOut = v.menu.filter((m) => !m.availableToday);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <OpenBadge open={v.openNow} />
          <SampleDataTag />
          {!v.landmark && <ApproximateBadge />}
        </div>
        <h1 className="text-[30px] leading-tight font-semibold">{v.businessName}</h1>
        <p className="text-muted first-letter:uppercase">
          {v.vendorType} · {v.areaName}
        </p>
      </header>

      <Card className="flex flex-col gap-3 text-[15px]">
        <p className="flex items-start gap-3">
          <Icon name="landmark" className="mt-0.5 text-muted" />
          <span>{v.landmark ?? `Somewhere in ${v.areaName}. The vendor hasn't added a landmark yet.`}</span>
        </p>
        {v.distanceLabel && (
          <p className="flex items-start gap-3">
            <Icon name="walk" className="mt-0.5 text-muted" />
            <span>{v.distanceLabel}</span>
          </p>
        )}
        {v.openFrom && v.openTo && (
          <p className="flex items-start gap-3">
            <Icon name="clock" className="mt-0.5 text-muted" />
            <span className="tabular-nums">
              Open {v.openFrom} to {v.openTo}
            </span>
          </p>
        )}
      </Card>

      <section aria-labelledby="menu-h" className="flex flex-col gap-4">
        <h2 id="menu-h" className="text-xl font-medium">
          Today&apos;s menu
        </h2>
        {v.menu.length === 0 && <p className="text-muted">No dishes listed yet.</p>}
        <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface">
          {[...available, ...soldOut].map((m) => (
            <li key={m.menuItemId} className="flex flex-col gap-2.5 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className={m.availableToday ? "font-medium" : "font-medium text-muted line-through"}>{m.name}</p>
                  <p className="text-sm text-muted">
                    {[m.portion, m.mealSlots.map((s) => SLOTS[s].label).join(", ")].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {m.availableToday ? (
                  <Price amount={m.priceNgn} />
                ) : (
                  <Badge tone="danger" icon="x">
                    Sold out
                  </Badge>
                )}
              </div>
              <FoodGroupTags groups={m.groups} />
              {m.agentTagged && (
                <Badge tone="agent" icon="spark" className="self-start">
                  Tagged by the agent
                </Badge>
              )}
            </li>
          ))}
        </ul>
        <AllergenNote />
      </section>
    </div>
  );
}

export function VendorDetailView() {
  const params = useParams<{ id: string }>();
  return (
    <RequireSession allow={(u) => !u.needsOnboarding}>
      {(user) => (
        <div className="flex flex-col gap-4">
          <ButtonLink
            href={user.role === "vendor" ? "/vendor" : "/around-me"}
            variant="ghost"
            icon="arrow-left"
            className="-ml-3 self-start"
          >
            {user.role === "vendor" ? "My questions" : "Around me"}
          </ButtonLink>
          <Detail id={params.id} />
        </div>
      )}
    </RequireSession>
  );
}
