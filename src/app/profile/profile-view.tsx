"use client";

import { toast } from "@/components/toast";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type {
  Area,
  AvoidTag,
  EaterOnboarding,
  EaterProfileView,
  MealSlot,
  PlanResponse,
  SessionUser,
} from "@/lib/contract";
import {
  avoidText,
  AreaPicker,
  AvoidsPicker,
  BUDGET_MAX,
  BUDGET_MIN,
  BudgetField,
  COOKING,
  CookingPicker,
  LandmarkField,
  MealsPicker,
  parseBudget,
} from "@/components/eater-fields";
import { Icon } from "@/components/icons";
import { PlanProgress } from "@/components/plan-progress";
import { SLOTS } from "@/components/plan";
import { RequireSession } from "@/components/require-session";
import { postJson, readJson } from "@/components/session";
import { SampleBadge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StateNotice } from "@/components/ui/notice";
import { formatNaira } from "@/components/ui/price";
import { FormSkeleton, PageSkeleton } from "@/components/ui/skeleton";

function Section({
  title,
  help,
  children,
}: {
  title: string;
  help?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-5 border-t border-line pt-8 first:border-0 first:pt-0 lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-xl font-medium">{title}</h2>
        {help && <p className="text-[15px] text-muted">{help}</p>}
      </div>
      <div className="flex min-w-0 flex-col gap-5">{children}</div>
    </section>
  );
}

/** Sample accounts: the same facts, read-only. */
function ReadOnly({ profile }: { profile: EaterProfileView }) {
  const rows: [string, string][] = [
    ["Area", profile.areaName],
    ["Daily budget", formatNaira(profile.budgetNgn)],
    ["Meals", profile.mealSlots.map((m) => SLOTS[m].label).join(", ")],
    [
      "Cooks at home",
      `${COOKING.find((c) => c.id === profile.homeCooking)?.label ?? profile.homeCooking}${
        profile.homeCookSlots.length
          ? ` (${profile.homeCookSlots.map((m) => SLOTS[m].label.toLowerCase()).join(", ")})`
          : ""
      }`,
    ],
    [
      "Avoids",
      avoidText(profile.avoidTags, profile.avoidOther ?? []),
    ],
  ];
  return (
    <div className="flex flex-col gap-5">
      <p className="flex items-start gap-2 rounded-control bg-warn-tint px-4 py-3 text-sm font-medium text-warn">
        <Icon name="info" size={18} className="mt-px" />
        Sample accounts can&apos;t be changed.
      </p>
      <Card padded={false}>
        <dl className="flex flex-col divide-y divide-line">
          {rows.map(([k, v]) => (
            <div
              key={k}
              className="flex items-baseline justify-between gap-4 px-5 py-4"
            >
              <dt className="text-sm text-muted">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  );
}

type Load =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "missing" }
  | { kind: "ready"; profile: EaterProfileView; areas: Area[] };

function Editor({
  profile,
  areas,
}: {
  profile: EaterProfileView;
  areas: Area[];
}) {
  const router = useRouter();
  const [areaId, setAreaId] = useState<string | null>(profile.areaId);
  const [landmark, setLandmark] = useState(profile.landmark ?? "");
  const [budgetText, setBudgetText] = useState(
    profile.budgetNgn.toLocaleString("en-NG"),
  );
  const [meals, setMeals] = useState<MealSlot[]>(profile.mealSlots);
  const [cooking, setCooking] = useState<EaterOnboarding["homeCooking"] | null>(
    profile.homeCooking,
  );
  const [cookSlots, setCookSlots] = useState<MealSlot[]>(profile.homeCookSlots);
  const [avoids, setAvoids] = useState<AvoidTag[]>(profile.avoidTags);
  const [avoidOther, setAvoidOther] = useState<string[]>(profile.avoidOther ?? []);
  const [avoidNothing, setAvoidNothing] = useState(
    profile.avoidTags.length === 0 && (profile.avoidOther ?? []).length === 0,
  );

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replanning, setReplanning] = useState(false);

  const budget = parseBudget(budgetText);
  const validCookSlots = cookSlots.filter((s) => meals.includes(s));
  const problems = [
    !areaId && "Pick your area.",
    (budget < BUDGET_MIN || budget > BUDGET_MAX) && "Check your daily budget.",
    meals.length === 0 && "Pick at least one meal.",
    cooking &&
      cooking !== "never" &&
      validCookSlots.length === 0 &&
      "Pick which meals you could cook.",
    !avoidNothing &&
      avoids.length === 0 &&
      avoidOther.length === 0 &&
      "Pick the foods you avoid, or Nothing.",
  ].filter(Boolean) as string[];

  // Any edit after a save makes it unsaved again.
  function edited<T>(set: (v: T) => void) {
    return (v: T) => {
      set(v);
      setSaved(false);
    };
  }

  async function save() {
    if (problems.length || !areaId || !cooking || saving) return;
    setSaving(true);
    setError(null);
    try {
      await postJson<SessionUser>("/api/onboarding/eater", {
        areaId,
        landmark: landmark.trim() || null,
        budgetNgn: budget,
        mealSlots: meals,
        homeCooking: cooking,
        homeCookSlots: cooking === "never" ? [] : validCookSlots,
        avoidTags: avoidNothing ? [] : avoids,
        avoidOther: avoidNothing ? [] : avoidOther,
        activityLevel: profile.activityLevel,
      } satisfies EaterOnboarding);
      setSaved(true);
      toast("Settings saved.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "That didn't save. Try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function planAgain() {
    if (replanning) return;
    setReplanning(true);
    setError(null);
    try {
      // Makes a fresh plan with the new settings (about half a minute), then shows it.
      await fetch("/api/plan/today", {
        method: "POST",
        signal: AbortSignal.timeout(120_000),
      }).then((r) => readJson<PlanResponse>(r));
      toast("Your new plan is ready.");
      router.push("/plan");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Couldn't make a new plan. Try again from Today's plan.",
      );
      setReplanning(false);
    }
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-8"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <Section title="Where you eat" help="Used to find vendors near you.">
        <AreaPicker areas={areas} value={areaId} onChange={edited(setAreaId)} onPlace={edited(setLandmark)} />
        <LandmarkField value={landmark} onChange={edited(setLandmark)} />
      </Section>
      <Section title="Daily budget" help="In naira. The plan stays within it.">
        <BudgetField text={budgetText} onText={edited(setBudgetText)} />
      </Section>
      <Section title="Meals you eat">
        <MealsPicker value={meals} onChange={edited(setMeals)} />
      </Section>
      <Section title="Cooking at home">
        <CookingPicker
          meals={meals}
          cooking={cooking}
          onCooking={edited(setCooking)}
          cookSlots={cookSlots}
          onCookSlots={edited(setCookSlots)}
        />
      </Section>
      <Section title="Foods you avoid" help="The plan leaves these out.">
        <AvoidsPicker
          avoids={avoids}
          other={avoidOther}
          nothing={avoidNothing}
          onChange={(a, o, n) => {
            setAvoids(a);
            setAvoidOther(o);
            setAvoidNothing(n);
            setSaved(false);
          }}
        />
      </Section>

      <div className="sticky bottom-[calc(var(--tabbar)+0.75rem)] z-10 mt-4 mb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col gap-3 rounded-card border border-line bg-surface p-4 shadow-[0_8px_28px_-12px_rgba(15,27,51,.28)] lg:flex-row lg:items-center lg:justify-end lg:[&>button]:w-auto lg:[&>button]:min-w-52 lg:[&>div]:mr-auto">
        <div aria-live="polite" className="flex flex-col gap-3 empty:hidden">
          {problems.length > 0 && (
            <p className="text-sm font-medium text-warn">{problems[0]}</p>
          )}
          {error && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-control bg-danger-tint px-4 py-3 text-sm font-medium text-danger"
            >
              <Icon name="alert" size={18} className="mt-px" />
              {error}
            </p>
          )}
          {saved && !replanning && (
            <p className="flex items-center gap-2 text-sm font-medium text-ok">
              <Icon name="check" size={18} />
              Saved. Today&apos;s plan still uses your old settings.
            </p>
          )}
          {replanning && (
            <PlanProgress compact title="Planning your day again" />
          )}
        </div>
        {saved ? (
          <Button
            size="lg"
            block
            icon="refresh"
            onClick={() => void planAgain()}
            disabled={replanning}
          >
            {replanning ? "Planning…" : "Plan today again"}
          </Button>
        ) : (
          <Button
            type="submit"
            size="lg"
            block
            loading={saving}
            disabled={problems.length > 0}
          >
            Save changes
          </Button>
        )}
      </div>
    </form>
  );
}

function Profile({ user }: { user: SessionUser }) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });

  const fetchAll = useCallback(async () => {
    setLoad({ kind: "loading" });
    try {
      const [profile, areas] = await Promise.all([
        fetch("/api/onboarding/eater", { cache: "no-store" }).then((r) =>
          readJson<EaterProfileView>(r),
        ),
        fetch("/api/areas").then((r) => readJson<Area[]>(r)),
      ]);
      setLoad({ kind: "ready", profile, areas });
    } catch (err) {
      setLoad(
        (err as { status?: number }).status === 404
          ? { kind: "missing" }
          : { kind: "error" },
      );
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchAll();
  }, [fetchAll]);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-[30px] leading-tight font-semibold">
            Your settings
          </h1>
          {user.isSample && <SampleBadge />}
        </div>
      </div>
      {load.kind === "loading" && <FormSkeleton sections={5} label="Loading your settings" />}
      {load.kind === "error" && (
        <StateNotice
          tone="danger"
          icon="offline"
          title="Couldn't load your settings"
          live
          action={
            <Button
              variant="secondary"
              icon="refresh"
              onClick={() => void fetchAll()}
            >
              Try again
            </Button>
          }
        >
          Check your connection, then try again.
        </StateNotice>
      )}
      {load.kind === "missing" && (
        <StateNotice
          tone="primary"
          icon="user"
          title="You haven't set up yet"
          action={
            <ButtonLink href="/onboarding/eater" iconAfter="arrow-right">
              Set up my profile
            </ButtonLink>
          }
        >
          Your area, your daily budget and the meals you eat. It takes about a
          minute.
        </StateNotice>
      )}
      {load.kind === "ready" &&
        (user.isSample ? (
          <ReadOnly profile={load.profile} />
        ) : (
          <Editor profile={load.profile} areas={load.areas} />
        ))}
    </div>
  );
}

export function ProfileView() {
  return (
    <RequireSession
      allow={(u) => u.role === "eater" && !u.needsOnboarding}
      fallback={
        <PageSkeleton label="Loading your settings">
          <FormSkeleton sections={5} label="" />
        </PageSkeleton>
      }
    >
      {(user) => <Profile user={user} />}
    </RequireSession>
  );
}
