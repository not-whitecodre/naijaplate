"use client";

import { DishPhotoZoom } from "@/components/dish-photo-zoom";
import { PinMap, osmLink } from "@/components/location/map";
import { hoursLabel, timeLabel } from "@/components/hours";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import type { VendorDetail } from "@/lib/contract";
import { FoodGroupTags } from "@/components/food-groups";
import { Icon } from "@/components/icons";
import { SLOTS } from "@/components/plan";
import { readJson, useSession } from "@/components/session";
import {
  ApproximateBadge,
  Badge,
  OpenBadge,
  SampleDataTag,
} from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AllergenNote, StateNotice } from "@/components/ui/notice";
import { Price } from "@/components/ui/price";
import { StorefrontSkeleton } from "@/components/ui/skeleton";
import { VendorCover } from "@/components/vendor-photo";
import { AppShell } from "@/components/app-shell";
import { PublicTopBar } from "@/components/public-top-bar";
import { QuietFooter } from "@/components/quiet-footer";

type Load =
  | { kind: "loading" }
  | { kind: "missing" }
  | { kind: "error" }
  | { kind: "ready"; vendor: VendorDetail };

function Detail({ id, aside }: { id: string; aside?: React.ReactNode }) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });

  const fetchVendor = useCallback(async () => {
    setLoad({ kind: "loading" });
    try {
      const vendor = await fetch(`/api/vendors/${encodeURIComponent(id)}`, {
        cache: "no-store",
      }).then((r) => readJson<VendorDetail>(r));
      setLoad({ kind: "ready", vendor });
    } catch (err) {
      setLoad(
        (err as { status?: number }).status === 404
          ? { kind: "missing" }
          : { kind: "error" },
      );
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchVendor();
  }, [fetchVendor]);

  if (load.kind === "loading") return <StorefrontSkeleton />;
  if (load.kind === "missing") {
    return (
      <StateNotice
        tone="neutral"
        icon="store"
        title="We couldn't find this vendor"
        action={
          <ButtonLink href="/market" variant="secondary">
            Go to the market
          </ButtonLink>
        }
      />
    );
  }
  if (load.kind === "error") {
    return (
      <StateNotice
        tone="danger"
        icon="offline"
        title="Couldn't load this vendor"
        live
        action={
          <Button
            variant="secondary"
            icon="refresh"
            onClick={() => void fetchVendor()}
          >
            Try again
          </Button>
        }
      >
        Check your connection, then try again.
      </StateNotice>
    );
  }

  const v = load.vendor;
  const available = v.menu.filter((m) => m.availableToday);
  const soldOut = v.menu.filter((m) => !m.availableToday);

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <VendorCover
        url={v.coverImageUrl}
        type={v.vendorType}
        seed={v.vendorId}
        name={v.businessName}
        className="aspect-[2/1] w-full rounded-card sm:aspect-[3/1] lg:aspect-[4/1]"
      />
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)] xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:items-start lg:gap-10">
        <div className="flex flex-col gap-6 lg:sticky lg:top-6">
          <header className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <OpenBadge
                open={v.openNow}
                opensAt={v.openFrom ? timeLabel(v.openFrom) : null}
              />
              {v.isSample && <SampleDataTag />}
              {!v.landmark && v.lat == null && <ApproximateBadge />}
            </div>
            <h1 className="text-[30px] leading-tight font-semibold">
              {v.businessName}
            </h1>
            <p className="text-muted first-letter:uppercase">
              {[v.vendorType === "other" ? null : v.vendorType, v.areaName]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </header>

          {v.lat != null && v.lng != null && (
            <div className="overflow-hidden rounded-card border border-line bg-surface">
              <div className="h-44">
                <PinMap lat={v.lat} lng={v.lng} interactive={false} label={`${v.businessName} on the map`} />
              </div>
              <a
                href={osmLink(v.lat, v.lng)}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-11 items-center justify-between gap-2 border-t border-line px-4 text-sm font-medium text-primary hover:bg-primary-tint"
              >
                Open in Maps
                <Icon name="arrow-right" size={16} />
              </a>
            </div>
          )}
          <Card className="flex flex-col gap-3 text-[15px]">
            <p className="flex items-start gap-3">
              <Icon name="pin" className="mt-0.5 shrink-0 text-muted" />
              <span>
                {v.landmark
                  ? `Near ${v.landmark}, ${v.areaName}`
                  : v.lat != null
                    ? v.areaName
                    : `Somewhere in ${v.areaName}. The vendor hasn't added a landmark yet.`}
              </span>
            </p>
            {v.directions && (
              <p className="flex items-start gap-3">
                <Icon name="info" className="mt-0.5 shrink-0 text-muted" />
                <span>{v.directions}</span>
              </p>
            )}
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
                  Open {hoursLabel(v.openFrom, v.openTo)}
                </span>
              </p>
            )}
          </Card>
          {aside}
        </div>

        <section aria-labelledby="menu-h" className="flex flex-col gap-4">
          <h2 id="menu-h" className="text-xl font-medium">
            Today&apos;s menu
          </h2>
          {v.menu.length === 0 && (
            <p className="text-muted">No dishes listed yet.</p>
          )}
          <ul className="np-stagger flex flex-col divide-y divide-line rounded-card border border-line bg-surface">
            {[...available, ...soldOut].map((m) => (
              <li key={m.menuItemId} className="flex gap-4 p-5">
                <DishPhotoZoom url={m.imageUrl} name={m.name} className="size-16 shrink-0 sm:size-20" bigClassName="size-[88px] sm:size-28" />
                <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p
                        className={
                          m.availableToday
                            ? "font-medium"
                            : "font-medium text-muted line-through"
                        }
                      >
                        {m.name}
                      </p>
                      <p className="text-sm text-muted">
                        {[
                          m.portion,
                          m.mealSlots.map((s) => SLOTS[s].label).join(", "),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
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
                  {m.description && <p className="text-[15px] leading-relaxed text-ink/80">{m.description}</p>}
                {m.ingredients && m.ingredients.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <p className="text-[13px] font-medium text-muted">Ingredients</p>
                    <ul className="flex flex-wrap gap-1.5" aria-label={`Ingredients in ${m.name}`}>
                      {m.ingredients.map((ing) => (
                        <li key={ing} className="rounded-full bg-canvas px-2.5 py-1 text-[13px]">
                          {ing}
                        </li>
                      ))}
                    </ul>
                    <p className="text-[12px] text-muted">Ask the vendor if you have an allergy.</p>
                  </div>
                )}
                <FoodGroupTags groups={m.groups} />
                  {m.agentTagged && (
                    <Badge tone="agent" icon="spark" className="self-start">
                      Tagged by the agent
                    </Badge>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <AllergenNote />
        </section>
      </div>
    </div>
  );
}

/** Shown to people who aren't signed in: what NaijaPlate would do with this menu. */
function JoinCard() {
  return (
    <section className="flex flex-col gap-4 rounded-card border border-primary/20 bg-primary-tint p-5">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-lg font-medium">
          Plan your day from vendors like this
        </h2>
        <p className="text-[15px] text-ink/75">
          Tell NaijaPlate your budget and area. Its agent plans balanced meals
          from what vendors near you have today.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <ButtonLink href="/signup?as=eater" iconAfter="arrow-right">
          Get started
        </ButtonLink>
        <ButtonLink href="/signin?sample=1" variant="ghost">
          Try a sample account
        </ButtonLink>
      </div>
    </section>
  );
}

export function VendorDetailView() {
  const params = useParams<{ id: string }>();
  const { state } = useSession();
  const user = state.kind === "ready" ? state.user : null;
  // Public storefront: anyone can open it. Signed-in people get a way back to their side.
  const back =
    user?.role === "vendor" && !user.needsOnboarding
      ? { href: "/vendor", label: "My shop" }
      : user?.role === "eater" && !user.needsOnboarding
        ? { href: "/around-me", label: "Around me" }
        : { href: "/market", label: "Market" };
  return (
    <div className="flex flex-col gap-4">
      <Link
        href={back.href}
        className="-ml-3 inline-flex min-h-11 items-center gap-1.5 self-start rounded-control px-3 text-sm font-medium text-primary hover:bg-primary-tint"
      >
        <Icon name="arrow-left" size={18} />
        {back.label}
      </Link>
      <Detail
        id={params.id}
        aside={state.kind === "ready" && !user ? <JoinCard /> : null}
      />
    </div>
  );
}

/** Signed-out visitors get the public storefront layout; signed-in people keep their app shell. */
export function VendorFrame() {
  const { state } = useSession();
  if (state.kind === "ready" && !state.user) {
    return (
      <>
        <PublicTopBar />
        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 pt-6 pb-16 lg:px-10 lg:pt-10">
          <VendorDetailView />
        </main>
        <QuietFooter className="max-w-5xl" />
      </>
    );
  }
  return (
    <AppShell width="store">
      <VendorDetailView />
    </AppShell>
  );
}
