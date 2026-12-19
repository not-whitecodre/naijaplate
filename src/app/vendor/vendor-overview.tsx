"use client";

import { DayAtAGlance } from "@/components/vendor/day-glance";
import { useSupplierAnswerDot } from "@/components/supplier/answer-dot";
import { toast } from "@/components/toast";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { SessionUser, VendorOverview } from "@/lib/contract";
import { cx } from "@/components/cx";
import { Icon, type IconName } from "@/components/icons";
import { RequireSession } from "@/components/require-session";
import { isReadyVendor, readJson } from "@/components/session";
import { TodayMenu } from "@/components/today-menu";
import { Button, ButtonLink } from "@/components/ui/button";
import { StateNotice } from "@/components/ui/notice";
import { ListSkeleton, PageSkeleton, Skeleton } from "@/components/ui/skeleton";
import { VendorPageHead } from "@/components/vendor-page";

function Stat({ label, value, icon, tone, href }: { label: string; value: number; icon: IconName; tone: string; href?: string }) {
  const body = (
    <>
      <span className={cx("grid size-10 place-items-center rounded-full", tone)}>
        <Icon name={icon} size={20} />
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="font-display text-[28px] leading-none font-semibold tabular-nums">{value}</span>
        <span className="text-sm text-muted">{label}</span>
      </span>
    </>
  );
  const cls = "flex h-full flex-col gap-4 rounded-card border border-line bg-surface p-5";
  return href ? (
    <Link href={href} className={cx(cls, "hover:border-primary")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** The storefront link a vendor can send to customers. */
function ShareCard({ vendorId, name }: { vendorId: string; name: string }) {
  const [copied, setCopied] = useState(false);
  const path = `/vendors/${encodeURIComponent(vendorId)}`;
  const url = typeof window === "undefined" ? path : `${window.location.origin}${path}`;
  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  return (
    <section aria-labelledby="share-h" className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5">
      <div className="flex flex-col gap-1.5">
        <h2 id="share-h" className="text-lg font-medium">
          Your shop page
        </h2>
        <p className="text-[15px] text-muted">Anyone can open it, no sign-in needed. Send it to your customers.</p>
      </div>
      <p className="truncate rounded-control bg-canvas px-4 py-3 font-mono text-sm text-ink/80">{url.replace(/^https?:\/\//, "")}</p>
      <div aria-live="polite" className="sr-only">
        {copied ? "Link copied" : ""}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          icon={copied ? "check" : "share"}
          onClick={async () => {
            if (canShare) {
              await navigator.share({ title: name, text: `${name} on NaijaPlate`, url }).catch(() => undefined);
              return;
            }
            await navigator.clipboard?.writeText(url).catch(() => undefined);
            setCopied(true);
            toast("Link copied.");
            setTimeout(() => setCopied(false), 2500);
          }}
        >
          {canShare ? "Share" : copied ? "Copied" : "Copy link"}
        </Button>
        <ButtonLink href={path} variant="ghost" iconAfter="arrow-right">
          See it
        </ButtonLink>
      </div>
    </section>
  );
}

type Load = { kind: "loading" } | { kind: "error" } | { kind: "ready"; o: VendorOverview };

function Overview({ user }: { user: SessionUser }) {
  const answerDot = useSupplierAnswerDot(true);
  // In the app there's no Suppliers tab, so the card moves up near the top there.
  const suppliersCard = (
    <Link
      href="/vendor/suppliers"
      className="flex items-center gap-3 rounded-card border border-line bg-surface p-4 hover:border-primary"
    >
      <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-ok-tint text-ok">
        <Icon name="crate" size={19} />
        {answerDot && <span aria-hidden className="absolute -top-0.5 -right-0.5 size-3 rounded-full border-2 border-surface bg-ok" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-medium">
          Suppliers near you
          {answerDot && <span className="sr-only"> (a supplier answered)</span>}
        </span>
        <span className="text-sm text-muted">Rice, pepper, oil and more, with their prices.</span>
      </span>
      <Icon name="chevron-right" size={18} className="text-muted" />
    </Link>
  );
  const [load, setLoad] = useState<Load>({ kind: "loading" });

  const fetchAll = useCallback(async () => {
    setLoad({ kind: "loading" });
    try {
      const o = await fetch("/api/vendor/overview", { cache: "no-store" }).then((r) => readJson<VendorOverview>(r));
      setLoad({ kind: "ready", o });
    } catch {
      setLoad({ kind: "error" });
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchAll();
  }, [fetchAll]);

  return (
    <div className="np-stagger flex flex-col gap-8">
      <VendorPageHead
        title="Today at your shop"
        shop={user.vendorName ?? user.displayName}
        sample={user.isSample}
        action={
          <ButtonLink href="/vendor/menu/add" icon="plus" className="self-start sm:self-auto">
            Add dishes
          </ButtonLink>
        }
      />

      {user.vendorId && <DayAtAGlance vendorId={user.vendorId} />}

      {load.kind === "loading" && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-36 rounded-card" />
          ))}
        </div>
      )}
      {load.kind === "error" && (
        <StateNotice
          tone="danger"
          icon="offline"
          title="Couldn't load your numbers"
          live
          action={<Button variant="secondary" icon="refresh" onClick={() => void fetchAll()}>Try again</Button>}
        >
          Check your connection, then try again.
        </StateNotice>
      )}
      {load.kind === "ready" && (
        <>
          <section aria-label="Today's numbers" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label="Dishes available" value={load.o.dishesAvailable} icon="check" tone="bg-ok-tint text-ok" href="/vendor/menu" />
            <Stat label="Sold out today" value={load.o.dishesSoldOut} icon="x" tone="bg-danger-tint text-danger" href="/vendor/menu" />
            <Stat label="Questions waiting" value={load.o.openQuestions} icon="chat" tone="bg-agent-tint text-agent" href="/vendor/questions" />
            <Stat label="Plans using your food today" value={load.o.plansUsingMyDishesToday} icon="plate" tone="bg-primary-tint text-primary" />
          </section>

          {load.o.openQuestions > 0 && (
            <Link
              href="/vendor/questions"
              className="flex items-center justify-between gap-4 rounded-card border border-agent-line bg-agent-tint p-5 hover:border-agent"
            >
              <span className="flex items-center gap-3">
                <Icon name="spark" className="text-agent" />
                <span className="font-medium text-agent">
                  I have {load.o.openQuestions} quick {load.o.openQuestions === 1 ? "question" : "questions"} for you
                </span>
              </span>
              <Icon name="chevron-right" className="text-agent" />
            </Link>
          )}
        </>
      )}

      <div className="hidden app:block">{suppliersCard}</div>

      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        {user.vendorId && <TodayMenu vendorId={user.vendorId} onChanged={() => void fetchAll()} />}
        {user.vendorId && (
          <div className="flex flex-col gap-4 lg:sticky lg:top-10">
            <ShareCard vendorId={user.vendorId} name={user.displayName} />
            <div className="app:hidden">{suppliersCard}</div>
          </div>
        )}
      </div>
    </div>
  );
}

export function VendorOverviewView() {
  return (
    <RequireSession
      allow={isReadyVendor}
      fallback={
        <PageSkeleton label="Loading your shop">
          <div aria-hidden className="grid w-full grid-cols-2 gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-36 rounded-card" />
            ))}
          </div>
          <ListSkeleton rows={4} thumb={false} label="" />
        </PageSkeleton>
      }
    >
      {(user) => <Overview user={user} />}
    </RequireSession>
  );
}
