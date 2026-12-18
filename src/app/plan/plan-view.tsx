"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { ChatLine, ChatReply, MealPlan, PlanResponse, SessionUser } from "@/lib/contract";
import { AgentAsk } from "@/components/agent-ask";
import { cx } from "@/components/cx";
import { PlanProgress } from "@/components/plan-progress";
import { AgentNote } from "@/components/agent-note";
import { Icon } from "@/components/icons";
import { DaySummary, MealCard } from "@/components/plan";
import { RequireSession } from "@/components/require-session";
import { postJson, readJson } from "@/components/session";
import { SampleBadge, SampleDataTag } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { AllergenNote, Disclaimer, ReplayBanner, StateNotice } from "@/components/ui/notice";

const LAGOS = "Africa/Lagos";

function timeOf(iso: string) {
  return new Intl.DateTimeFormat("en-NG", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: LAGOS }).format(
    new Date(iso),
  );
}

function dayOf(planDate: string) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: LAGOS }).format(
    new Date(`${planDate}T12:00:00+01:00`),
  );
}

type State =
  | { kind: "planning" }
  | { kind: "error" }
  | { kind: "done"; res: PlanResponse; replanning?: boolean; replanError?: string };

/** First load: a cached plan returns at once, so wait a moment before showing progress. */
function Planning() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShow(true), 400);
    return () => clearTimeout(t);
  }, []);
  return show ? <PlanProgress title="Planning your day" /> : <span className="sr-only" role="status">Loading your plan</span>;
}

function PlanBody({
  plan,
  onReplan,
  replanning,
  replanError,
  ask,
}: {
  plan: MealPlan;
  onReplan?: () => void;
  replanning?: boolean;
  replanError?: string;
  ask?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div
        aria-busy={replanning || undefined}
        className={cx("flex flex-col gap-6 transition-opacity duration-300", replanning && "pointer-events-none opacity-45 select-none")}
      >
      {plan.generatedBy === "replayed" && <ReplayBanner />}
      {plan.summary && <AgentNote title="Your day">{plan.summary}</AgentNote>}

      <section aria-labelledby="meals-h" className="flex flex-col gap-4">
        <h2 id="meals-h" className="sr-only">
          Meals
        </h2>
        {plan.meals.map((m) => (
          <MealCard key={`${m.slot}-${m.items.map((i) => i.name).join()}`} meal={m} />
        ))}
      </section>

      <DaySummary plan={plan} />
      </div>

      {!replanning && ask}

      <div className="flex flex-col gap-3">
        <Disclaimer />
        <AllergenNote />
        <p className="text-[13px] text-muted">Planned by the agent today at {timeOf(plan.createdAt)}.</p>
      </div>

      {replanning && <PlanProgress compact title="Making a new plan. Your current plan stays until it's ready." />}
      {replanError && (
        <p role="alert" className="flex items-start gap-2 rounded-control bg-danger-tint px-4 py-3 text-sm font-medium text-danger">
          <Icon name="alert" size={18} className="mt-px" />
          {replanError}
        </p>
      )}
      {onReplan && (
        <Button variant="secondary" icon="refresh" block onClick={onReplan} disabled={replanning}>
          {replanning ? "Planning…" : "Plan today again"}
        </Button>
      )}
    </div>
  );
}

function PlanScreen({ user }: { user: SessionUser }) {
  const [state, setState] = useState<State>({ kind: "planning" });
  const inFlight = useRef(false);

  const load = useCallback(async (method: "GET" | "POST") => {
    if (inFlight.current) return; // never stack plan requests
    inFlight.current = true;
    // "Plan again" keeps the current plan on screen, dimmed; anything else shows progress.
    setState((prev) =>
      method === "POST" && prev.kind === "done" && prev.res.status === "ok"
        ? { ...prev, replanning: true, replanError: undefined }
        : { kind: "planning" },
    );
    try {
      const res = await fetch("/api/plan/today", { method, cache: "no-store", signal: AbortSignal.timeout(120_000) }).then(
        (r) => readJson<PlanResponse>(r),
      );
      setState((prev) => {
        // A finished "Plan again": bring the new plan into view from the top.
        if (prev.kind === "done" && prev.replanning) {
          const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }));
        }
        return { kind: "done", res };
      });
    } catch {
      setState((prev) =>
        prev.kind === "done" && prev.res.status === "ok"
          ? { ...prev, replanning: false, replanError: "Couldn't make a new plan. Your plan is unchanged. Try again in a moment." }
          : { kind: "error" },
      );
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    // GET only: it returns today's saved plan, or asks the agent once.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load("GET");
  }, [load]);

  const planDate = state.kind === "done" && state.res.status === "ok" ? state.res.plan.planDate : null;

  // Today's earlier questions, for the "Earlier today" list. Cheap read, no model call.
  const [history, setHistory] = useState<ChatLine[]>([]);
  const hasPlan = planDate !== null;
  useEffect(() => {
    if (!hasPlan) return;
    fetch("/api/chat", { cache: "no-store" })
      .then((r) => readJson<{ messages: ChatLine[] }>(r))
      .then((d) => setHistory(d.messages))
      .catch(() => setHistory([]));
  }, [hasPlan]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-muted">{planDate ? dayOf(planDate) : "Today"}</p>
          <SampleDataTag />
          {user.isSample && <SampleBadge />}
        </div>
        <h1 className="text-[30px] leading-tight font-semibold">Today&apos;s plan</h1>
      </div>

      {state.kind === "planning" && <Planning />}

      {state.kind === "error" && (
        <StateNotice
          tone="danger"
          icon="alert"
          title="Couldn't load your plan"
          live
          action={<Button variant="secondary" icon="refresh" onClick={() => void load("GET")}>Try again</Button>}
        >
          Check your connection, then try again.
        </StateNotice>
      )}

      {state.kind === "done" && state.res.status === "no_profile" && (
        <StateNotice
          tone="primary"
          icon="user"
          title="Tell us a little about you first"
          action={<ButtonLink href="/onboarding/eater" iconAfter="arrow-right">Set up my profile</ButtonLink>}
        >
          Your area, your daily budget and the meals you eat. It takes about a minute.
        </StateNotice>
      )}

      {state.kind === "done" && state.res.status === "offline" && (
        <>
          <StateNotice
            tone="danger"
            icon="offline"
            title={/^The planner is offline/.test(state.res.message) ? "The planner is offline" : "No new plan this time"}
            live
            action={<Button variant="secondary" icon="refresh" onClick={() => void load("GET")}>Try again</Button>}
          >
            {state.res.message}
          </StateNotice>
          {state.res.lastPlan && (
            <section aria-labelledby="last-h" className="flex flex-col gap-4">
              <h2 id="last-h" className="flex items-center gap-2 text-lg font-medium">
                <Icon name="clock" className="text-muted" />
                Your plan made today at {timeOf(state.res.lastPlan.createdAt)}
              </h2>
              <PlanBody plan={state.res.lastPlan} />
            </section>
          )}
        </>
      )}

      {state.kind === "done" && state.res.status === "ok" && (
        <PlanBody
          plan={state.res.plan}
          replanning={state.replanning}
          replanError={state.replanError}
          onReplan={() => void load("POST")}
          ask={
            <AgentAsk
              key={state.res.plan.planDate}
              ask={(text) => postJson<ChatReply>("/api/chat", { text })}
              history={history}
              onPlan={(plan) => setState({ kind: "done", res: { status: "ok", plan } })}
            />
          }
        />
      )}

      <Link
        href="/profile"
        className="flex items-center justify-between gap-3 rounded-card border border-line bg-surface p-5 hover:border-primary"
      >
        <span className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-primary-tint text-primary">
            <Icon name="user" size={20} />
          </span>
          <span className="flex flex-col">
            <span className="font-medium">Your settings</span>
            <span className="text-sm text-muted">Budget, meals, cooking and foods you avoid</span>
          </span>
        </span>
        <Icon name="chevron-right" className="text-muted" />
      </Link>

      <Link
        href="/around-me"
        className="flex items-center justify-between gap-3 rounded-card border border-line bg-surface p-5 hover:border-primary"
      >
        <span className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-primary-tint text-primary">
            <Icon name="store" size={20} />
          </span>
          <span className="flex flex-col">
            <span className="font-medium">Vendors around you</span>
            <span className="text-sm text-muted">See who is open and what they have today</span>
          </span>
        </span>
        <Icon name="chevron-right" className="text-muted" />
      </Link>
    </div>
  );
}

export function PlanView() {
  return <RequireSession>{(user) => <PlanScreen user={user} />}</RequireSession>;
}
