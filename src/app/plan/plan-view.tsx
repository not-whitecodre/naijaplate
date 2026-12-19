"use client";

import { PageSkeleton, PlanSkeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/toast";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatLine, ChatReply, MealPlan, PlanResponse, SessionUser } from "@/lib/contract";
import { AgentAsk } from "@/components/agent-ask";
import { AskSheet } from "@/components/ask-sheet";
import { formatNaira } from "@/components/ui/price";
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
  | { kind: "checking" } // looking for today's saved plan: a skeleton, never "planning"
  | { kind: "planning" } // the agent is really making one
  | { kind: "error"; offline: boolean }
  | { kind: "done"; res: PlanResponse; replanning?: boolean; replanError?: string };

function PlanBody({
  plan,
  onReplan,
  replanning,
  replanError,
}: {
  plan: MealPlan;
  onReplan?: () => void;
  replanning?: boolean;
  replanError?: string;
}) {
  const dim = cx("transition-opacity duration-300", replanning && "pointer-events-none opacity-45 select-none");
  return (
    // Phones: one column. Laptops: meals on the left, the day and the agent on the right.
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] lg:items-start lg:gap-10">
      <div aria-busy={replanning || undefined} className={cx("flex flex-col gap-6", dim)}>
        {plan.generatedBy === "replayed" && <ReplayBanner />}
        {plan.summary && <AgentNote title="Your day">{plan.summary}</AgentNote>}

        <section aria-labelledby="meals-h" className="np-stagger flex flex-col gap-4">
          <h2 id="meals-h" className="sr-only">
            Meals
          </h2>
          {plan.meals.map((m) => (
            <MealCard key={`${m.slot}-${m.items.map((i) => i.name).join()}`} meal={m} />
          ))}
        </section>
      </div>

      <aside aria-label="Your day" className="flex flex-col gap-6 lg:sticky lg:top-10">
        <div className={dim}>
          <DaySummary plan={plan} />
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

        <div className="flex flex-col gap-3">
          <Disclaimer />
          <AllergenNote />
          <p className="text-[13px] text-muted">Planned by the agent today at {timeOf(plan.createdAt)}.</p>
        </div>
      </aside>
    </div>
  );
}

function PlanScreen({ user }: { user: SessionUser }) {
  const [state, setState] = useState<State>({ kind: "checking" });
  const inFlight = useRef(false);

  // PEEK: today's saved plan only, never starts the agent. GET: the saved plan, or make one. POST: plan again.
  const load = useCallback(async (method: "PEEK" | "GET" | "POST") => {
    if (inFlight.current) return; // never stack plan requests
    inFlight.current = true;
    const get = (m: "PEEK" | "GET" | "POST") =>
      fetch(m === "PEEK" ? "/api/plan/today?peek=1" : "/api/plan/today", {
        method: m === "POST" ? "POST" : "GET",
        cache: "no-store",
        signal: AbortSignal.timeout(120_000),
      }).then((r) => readJson<PlanResponse>(r));
    // "Plan again" keeps the current plan on screen, dimmed; anything else shows progress.
    setState((prev) =>
      method === "POST" && prev.kind === "done" && prev.res.status === "ok"
        ? { ...prev, replanning: true, replanError: undefined }
        : method === "PEEK"
          ? { kind: "checking" }
          : { kind: "planning" },
    );
    try {
      let res = await get(method);
      if (res.status === "none") {
        // Nothing saved for today: only now is the agent really planning.
        setState({ kind: "planning" });
        res = await get("GET");
      }
      if (res.status === "none") throw new Error("No plan came back.");
      if (method === "POST" && res.status === "ok") toast("Your new plan is ready.");
      if (res.status === "ok") rememberPlan(res.plan);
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
          : { kind: "error", offline: typeof navigator !== "undefined" && !navigator.onLine },
      );
    } finally {
      inFlight.current = false;
    }
  }, []);

  // Lost the connection while loading: try once more by itself when it comes back.
  const waitingForNetwork = state.kind === "error" && state.offline;
  useEffect(() => {
    if (!waitingForNetwork) return;
    const back = () => void load("PEEK");
    window.addEventListener("online", back, { once: true });
    return () => window.removeEventListener("online", back);
  }, [waitingForNetwork, load]);

  useEffect(() => {
    // Peek first: a saved plan shows without any "planning" screen; the agent runs only when there is none.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load("PEEK");
  }, [load]);

  const planDate = state.kind === "done" && state.res.status === "ok" ? state.res.plan.planDate : null;

  // Today's earlier questions, for the "Earlier today" list. Cheap read, no model call.
  const [history, setHistory] = useState<ChatLine[]>([]);
  const [askOpen, setAskOpen] = useState(false);
  const [unread, setUnread] = useState(false);
  const askOpenRef = useRef(false);
  useEffect(() => {
    askOpenRef.current = askOpen;
  }, [askOpen]);
  const closeAsk = useCallback(() => setAskOpen(false), []);
  const okPlan = state.kind === "done" && state.res.status === "ok" ? state.res.plan : null;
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
        <div className="flex items-center justify-between gap-3">
          <h1 className="min-w-0 text-[30px] leading-tight font-semibold">Today&apos;s plan</h1>
          {okPlan && (
            <button
              type="button"
              onClick={() => {
                setAskOpen(true);
                setUnread(false);
              }}
              disabled={state.kind === "done" && state.replanning}
              aria-haspopup="dialog"
              className="relative inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-agent-line bg-surface pr-4 pl-2 text-[15px] font-medium text-agent transition-[background-color,transform] duration-150 hover:bg-agent-tint active:scale-[0.98] disabled:opacity-50 motion-reduce:transition-none"
            >
              <span className="grid size-7 place-items-center rounded-full bg-agent text-white">
                <Icon name="spark" size={15} />
              </span>
              <span className="sm:hidden">Ask</span>
              <span className="hidden sm:inline">Ask about this plan</span>
              {unread && (
                <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full border-2 border-surface bg-agent">
                  <span className="sr-only">New answer</span>
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {state.kind === "checking" && <PlanSkeleton />}

      {state.kind === "planning" && (
        <div className="w-full max-w-xl">
          <PlanProgress title="Planning your day" />
        </div>
      )}

      {state.kind === "error" && (
        <StateNotice
          tone="danger"
          icon={state.offline ? "offline" : "alert"}
          title={state.offline ? "You're offline" : "Couldn't load your plan"}
          live
          action={<Button variant="secondary" icon="refresh" onClick={() => void load("PEEK")}>Try again</Button>}
        >
          {state.offline
            ? "Your connection dropped. Your plan will load by itself when you're back online."
            : "Check your connection, then try again."}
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
            action={<Button variant="secondary" icon="refresh" onClick={() => void load("PEEK")}>Try again</Button>}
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
        />
      )}

      {/* Stays mounted while closed, so the conversation and a question in flight survive. */}
      {okPlan && (
        <AskSheet open={askOpen} title="Ask about today's plan" onClose={closeAsk}>
          <AgentAsk
            key={okPlan.planDate}
            variant="sheet"
            context={planContext(okPlan)}
            ask={(text) => postJson<ChatReply>("/api/chat", { text })}
            history={history}
            onAnswer={() => {
              if (!askOpenRef.current) setUnread(true);
            }}
            onPlan={(plan) => {
              rememberPlan(plan);
              setState({ kind: "done", res: { status: "ok", plan } });
              toast("Plan updated.");
            }}
          />
        </AskSheet>
      )}

    </div>
  );
}


/** What the agent is looking at, in one line: "About today's plan: ₦2,400 of ₦2,500 · Breakfast, lunch, dinner". */
function planContext(plan: MealPlan) {
  const slots = plan.meals.map((m) => SLOT_NAMES[m.slot] ?? m.slot);
  const list = slots.map((x, i) => (i === 0 ? x : x.toLowerCase())).join(", ");
  return `About today's plan: ${formatNaira(plan.totalCostNgn)} of ${formatNaira(plan.budgetNgn)} · ${list}`;
}

/** A tiny summary for the offline page (meal names only), kept on this phone. */
const SLOT_NAMES: Record<string, string> = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snack" };
function rememberPlan(plan: MealPlan) {
  try {
    const when = new Date(plan.createdAt).toLocaleString("en-NG", { weekday: "short", hour: "numeric", minute: "2-digit" });
    const meals = plan.meals.map((m) => ({
      slot: SLOT_NAMES[m.slot] ?? m.slot,
      text: m.items.map((it) => it.name).join(", ") + (m.vendorName ? ` · ${m.vendorName}` : " · cook at home"),
    }));
    localStorage.setItem("np-last-plan", JSON.stringify({ when: `from ${when}`, meals }));
  } catch {}
}

export function PlanView() {
  return (
    <RequireSession
      fallback={
        <PageSkeleton label="Loading your plan">
          <PlanSkeleton label="" />
        </PageSkeleton>
      }
    >
      {(user) => <PlanScreen user={user} />}
    </RequireSession>
  );
}
