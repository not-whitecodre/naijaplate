"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { VendorInsights } from "@/lib/contract";
import { AgentNote } from "@/components/agent-note";
import { cx } from "@/components/cx";
import { Icon, type IconName } from "@/components/icons";
import { readJson } from "@/components/session";
import { Skeleton } from "@/components/ui/skeleton";

/*
  "Your day at a glance" on the vendor Overview. The facts are real counts;
  the agent's lines only put those counts into plain words (none when the
  model is offline, then the facts show alone). Kept in sessionStorage for
  15 minutes so moving between tabs doesn't ask the agent again.
*/
const TTL = 15 * 60_000;
const key = (vendorId: string) => `np-insights:${vendorId}`;

type State = { kind: "loading" } | { kind: "ready"; data: VendorInsights } | { kind: "error" };

function cached(vendorId: string): VendorInsights | null {
  try {
    const raw = sessionStorage.getItem(key(vendorId));
    if (!raw) return null;
    const { at, data } = JSON.parse(raw) as { at: number; data: VendorInsights };
    return Date.now() - at < TTL ? data : null;
  } catch {
    return null;
  }
}

/** Shared by the card and the "add photos" line, so the page asks once. */
const inflight = new Map<string, Promise<VendorInsights>>();
function loadInsights(vendorId: string): Promise<VendorInsights> {
  const hit = cached(vendorId);
  if (hit) return Promise.resolve(hit);
  let p = inflight.get(vendorId);
  if (!p) {
    p = fetch("/api/vendor/insights", { cache: "no-store" })
      .then((r) => readJson<VendorInsights>(r))
      .then((data) => {
        try {
          sessionStorage.setItem(key(vendorId), JSON.stringify({ at: Date.now(), data }));
        } catch {}
        return data;
      })
      .finally(() => inflight.delete(vendorId));
    inflight.set(vendorId, p);
  }
  return p;
}

export function useInsights(vendorId: string | undefined): State {
  const [state, setState] = useState<State>({ kind: "loading" });
  useEffect(() => {
    if (!vendorId) return;
    let live = true;
    loadInsights(vendorId).then(
      (data) => live && setState({ kind: "ready", data }),
      () => live && setState({ kind: "error" }),
    );
    return () => {
      live = false;
    };
  }, [vendorId]);
  return state;
}

type Fact = { text: string; icon: IconName; href?: string };

function factsOf(d: VendorInsights): Fact[] {
  const f = d.facts;
  const out: Fact[] = [];
  out.push({ text: `${f.plansToday} ${f.plansToday === 1 ? "plan uses" : "plans use"} your food today`, icon: "plate" });
  if (f.topDish) out.push({ text: `Top dish: ${f.topDish.name}, ${f.topDish.eaters} ${f.topDish.eaters === 1 ? "eater" : "eaters"}`, icon: "spark" });
  if (f.dishesNoPhoto > 0)
    out.push({ text: `${f.dishesNoPhoto} ${f.dishesNoPhoto === 1 ? "dish has" : "dishes have"} no photo`, icon: "camera", href: "/vendor/menu" });
  if (f.oldPrices > 0) out.push({ text: `${f.oldPrices} ${f.oldPrices === 1 ? "price is" : "prices are"} old`, icon: "clock", href: "/vendor/questions" });
  if (f.unpicked.length > 0) out.push({ text: `Not in a plan yet: ${f.unpicked.join(", ")}`, icon: "info" });
  return out;
}

export function DayAtAGlance({ vendorId }: { vendorId: string }) {
  const state = useInsights(vendorId);

  if (state.kind === "loading") {
    return (
      <div aria-hidden className="flex min-h-36 flex-col gap-3 rounded-control border border-agent-line bg-agent-tint p-5">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
        <div className="mt-1 flex gap-2">
          <Skeleton className="h-8 w-44 rounded-full" />
          <Skeleton className="h-8 w-36 rounded-full" />
        </div>
      </div>
    );
  }
  if (state.kind === "error") return null; // the numbers below still show; this card is extra

  const d = state.data;
  const f = d.facts;
  const empty = f.plansToday === 0 && f.dishesNoPhoto === 0 && f.oldPrices === 0;
  const lines = d.status === "ok" ? d.lines.filter((l) => l.trim()) : [];

  return (
    <section aria-label="Your day at a glance" className="np-fade">
      <AgentNote title="Your day at a glance">
        <div className="flex flex-col gap-3">
          {empty ? (
            <p>No plans use your food yet today. Add photos and a short description so eaters can see what you sell.</p>
          ) : (
            lines.map((l, i) => <p key={i}>{l}</p>)
          )}
          <ul className="flex flex-wrap gap-2">
            {factsOf(d).map((x) => {
              const inner = (
                <>
                  <Icon name={x.icon} size={15} />
                  <span>{x.text}</span>
                  {x.href && <Icon name="chevron-right" size={14} />}
                </>
              );
              const cls = cx(
                "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium",
                x.href ? "border-agent-line bg-surface text-agent hover:border-agent" : "border-transparent bg-surface/70 text-ink/80",
              );
              return (
                <li key={x.text} className="max-w-full">
                  {x.href ? (
                    <Link href={x.href} className={cls}>
                      {inner}
                    </Link>
                  ) : (
                    <span className={cls}>{inner}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </AgentNote>
    </section>
  );
}

/** Under "Your menu today": a nudge when some dishes have no photo. */
export function PhotoNudge({ vendorId }: { vendorId: string }) {
  const state = useInsights(vendorId);
  if (state.kind !== "ready" || state.data.facts.dishesNoPhoto === 0) return null;
  return (
    <p className="text-sm text-muted">
      Dishes with photos are easier to trust.{" "}
      <Link href="/vendor/menu" className="font-medium text-primary underline-offset-4 hover:underline">
        Add one.
      </Link>
    </p>
  );
}
