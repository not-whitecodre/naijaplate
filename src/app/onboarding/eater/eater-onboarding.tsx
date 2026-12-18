"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Area, AvoidTag, EaterOnboarding, MealSlot, SessionUser } from "@/lib/contract";
import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";
import { RequireSession } from "@/components/require-session";
import { readJson } from "@/components/session";
import { SLOTS } from "@/components/plan";
import { StepCount } from "@/components/vendor-flow";
import { Button } from "@/components/ui/button";
import { ChoiceButton, ChoiceGrid } from "@/components/ui/choice-button";
import { TextField } from "@/components/ui/field";
import { StateNotice } from "@/components/ui/notice";
import { LoadingCard } from "@/components/ui/skeleton";
import { formatNaira } from "@/components/ui/price";
import { LIVE, saveEaterOnboarding } from "@/mocks/api";

const TOTAL = 5;
const BUDGET_MIN = 300;
const BUDGET_MAX = 100_000;
const QUICK_BUDGETS = [1500, 2500, 4000];
const MEALS: MealSlot[] = ["breakfast", "lunch", "dinner", "snack"];
const AVOIDS: { id: AvoidTag; label: string }[] = [
  { id: "fish", label: "Fish" },
  { id: "egg", label: "Egg" },
  { id: "meat", label: "Meat" },
  { id: "milk", label: "Milk" },
  { id: "groundnut", label: "Groundnut" },
];
const COOKING: { id: EaterOnboarding["homeCooking"]; label: string }[] = [
  { id: "never", label: "Never" },
  { id: "sometimes", label: "Sometimes" },
  { id: "often", label: "Often" },
];

function toggle<T>(list: T[], item: T) {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

function parseBudget(text: string) {
  const n = Number(text.replace(/[^\d]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function Flow({ user }: { user: SessionUser }) {
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const [step, setStep] = useState(1);
  const [areas, setAreas] = useState<{ kind: "loading" } | { kind: "error" } | { kind: "ready"; list: Area[] }>({ kind: "loading" });

  const [areaId, setAreaId] = useState<string | null>(null);
  const [landmark, setLandmark] = useState("");
  const [budgetText, setBudgetText] = useState("");
  const [meals, setMeals] = useState<MealSlot[]>([]);
  const [cooking, setCooking] = useState<EaterOnboarding["homeCooking"] | null>(null);
  const [cookSlots, setCookSlots] = useState<MealSlot[]>([]);
  const [avoids, setAvoids] = useState<AvoidTag[]>([]);
  const [avoidNothing, setAvoidNothing] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function loadAreas() {
    setAreas({ kind: "loading" });
    try {
      const list = await fetch("/api/areas").then((r) => readJson<Area[]>(r));
      setAreas({ kind: "ready", list });
    } catch {
      setAreas({ kind: "error" });
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadAreas();
  }, []);

  // Move focus to the new question so screen readers announce it.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  const budget = parseBudget(budgetText);
  const budgetError =
    budgetText && (budget < BUDGET_MIN || budget > BUDGET_MAX)
      ? `Enter an amount between ${formatNaira(BUDGET_MIN)} and ${formatNaira(BUDGET_MAX)}.`
      : undefined;

  // Cook slots only make sense for meals they eat.
  const validCookSlots = cookSlots.filter((s) => meals.includes(s));

  const canContinue = [
    false,
    areaId !== null,
    budget >= BUDGET_MIN && budget <= BUDGET_MAX,
    meals.length > 0,
    cooking !== null && (cooking === "never" || validCookSlots.length > 0),
    avoidNothing || avoids.length > 0,
  ][step];

  async function finish() {
    if (!areaId || !cooking) return;
    setSaving(true);
    setSaveError(null);
    const data: EaterOnboarding = {
      areaId,
      landmark: landmark.trim() || null,
      budgetNgn: budget,
      mealSlots: meals,
      homeCooking: cooking,
      homeCookSlots: cooking === "never" ? [] : validCookSlots,
      avoidTags: avoidNothing ? [] : avoids,
    };
    try {
      await saveEaterOnboarding(data);
      router.push("/plan");
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "That didn't save. Try again.");
      setSaving(false);
    }
  }

  function next() {
    if (!canContinue) return;
    if (step < TOTAL) setStep(step + 1);
    else void finish();
  }

  const questions: Record<number, { q: string; help?: string }> = {
    1: { q: "Where do you usually eat?", help: "We use this to find vendors near you." },
    2: { q: "How much can you spend on food each day?", help: "In naira. The plan stays within it." },
    3: { q: "Which meals do you eat?", help: "Pick all that apply." },
    4: { q: "Do you cook at home?" },
    5: { q: "Are there foods you avoid?", help: "Pick all that apply. The plan will leave them out." },
  };

  return (
    <form
      className="flex flex-col gap-8"
      onSubmit={(e) => {
        e.preventDefault();
        next();
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <StepCount step={step} total={TOTAL} />
        {step > 1 && (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            disabled={saving}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-sm font-medium text-primary hover:bg-primary-tint"
          >
            <Icon name="arrow-left" size={18} />
            Back
          </button>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <h1 ref={headingRef} tabIndex={-1} className="text-[28px] leading-[1.15] font-medium focus:outline-none">
          {step === 1 && user.displayName && !user.isSample ? `Hi ${user.displayName.split(/\s+/)[0]}. ` : ""}
          {questions[step].q}
        </h1>
        {questions[step].help && <p className="text-base text-muted">{questions[step].help}</p>}
      </div>

      {/* Step 1: area and an optional private landmark */}
      {step === 1 && (
        <div className="flex flex-col gap-8">
          {areas.kind === "loading" && <LoadingCard label="Loading areas" />}
          {areas.kind === "error" && (
            <StateNotice
              tone="danger"
              icon="offline"
              title="Couldn't load the areas"
              action={<Button variant="secondary" icon="refresh" onClick={() => void loadAreas()}>Try again</Button>}
            />
          )}
          {areas.kind === "ready" && (
            <fieldset>
              <legend className="sr-only">Area</legend>
              <ChoiceGrid>
                {areas.list.map((a) => (
                  <ChoiceButton key={a.areaId} icon="landmark" tone="primary" selected={areaId === a.areaId} onClick={() => setAreaId(a.areaId)}>
                    {a.name}
                  </ChoiceButton>
                ))}
              </ChoiceGrid>
            </fieldset>
          )}
          <TextField
            label="A place people know near you (optional)"
            hint="For example, a junction, school or market. It stays private: only you see it, and it is never sent to the agent."
            value={landmark}
            onChange={(e) => setLandmark(e.target.value)}
            maxLength={120}
            autoComplete="off"
          />
        </div>
      )}

      {/* Step 2: budget */}
      {step === 2 && (
        <div className="flex flex-col gap-6">
          <TextField
              label="Daily food budget"
              prefix="₦"
              inputMode="numeric"
              autoComplete="off"
              placeholder="2,500"
              value={budgetText}
              onChange={(e) => {
                const n = parseBudget(e.target.value);
                setBudgetText(e.target.value === "" ? "" : n.toLocaleString("en-NG"));
              }}
              error={budgetError}
              large
              className="tabular-nums"
            />
          <div className="flex flex-col gap-3">
            <p className="text-sm font-medium" id="quick-budget">
              Quick picks
            </p>
            <div role="group" aria-labelledby="quick-budget" className="grid grid-cols-3 gap-3">
              {QUICK_BUDGETS.map((b) => (
                <button
                  key={b}
                  type="button"
                  aria-pressed={budget === b}
                  onClick={() => setBudgetText(b.toLocaleString("en-NG"))}
                  className={cx(
                    "min-h-13 rounded-control border font-medium whitespace-nowrap tabular-nums transition-colors",
                    budget === b ? "border-primary bg-primary-tint text-primary ring-1 ring-primary" : "border-line bg-surface hover:border-primary",
                  )}
                >
                  {formatNaira(b)}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Step 3: meals */}
      {step === 3 && (
        <fieldset>
          <legend className="sr-only">Meals you eat</legend>
          <ChoiceGrid>
            {MEALS.map((m) => (
              <ChoiceButton key={m} icon={SLOTS[m].icon} tone="primary" selected={meals.includes(m)} onClick={() => setMeals(toggle(meals, m))}>
                {SLOTS[m].label}
              </ChoiceButton>
            ))}
          </ChoiceGrid>
        </fieldset>
      )}

      {/* Step 4: home cooking, then which meals */}
      {step === 4 && (
        <div className="flex flex-col gap-8">
          <fieldset>
            <legend className="sr-only">How often you cook</legend>
            <ChoiceGrid columns={1}>
              {COOKING.map((c) => (
                <ChoiceButton
                  key={c.id}
                  icon={c.id === "never" ? "store" : "home"}
                  tone="primary"
                  selected={cooking === c.id}
                  onClick={() => setCooking(c.id)}
                  layout="row"
                >
                  {c.label}
                </ChoiceButton>
              ))}
            </ChoiceGrid>
          </fieldset>
          {cooking && cooking !== "never" && (
            <fieldset className="flex flex-col gap-4">
              <legend className="mb-4 font-display text-xl font-medium">Which meals could you cook?</legend>
              <ChoiceGrid>
                {meals.map((m) => (
                  <ChoiceButton key={m} icon={SLOTS[m].icon} tone="primary" selected={cookSlots.includes(m)} onClick={() => setCookSlots(toggle(cookSlots, m))}>
                    {SLOTS[m].label}
                  </ChoiceButton>
                ))}
              </ChoiceGrid>
            </fieldset>
          )}
        </div>
      )}

      {/* Step 5: foods to avoid */}
      {step === 5 && (
        <fieldset>
          <legend className="sr-only">Foods you avoid</legend>
          <ChoiceGrid>
            {AVOIDS.map((a) => (
              <ChoiceButton
                key={a.id}
                icon="x"
                tone="danger"
                selected={avoids.includes(a.id)}
                onClick={() => {
                  setAvoidNothing(false);
                  setAvoids(toggle(avoids, a.id));
                }}
              >
                {a.label}
              </ChoiceButton>
            ))}
            <ChoiceButton
              icon="check"
              tone="ok"
              selected={avoidNothing}
              onClick={() => {
                setAvoids([]);
                setAvoidNothing(!avoidNothing);
              }}
            >
              Nothing
            </ChoiceButton>
          </ChoiceGrid>
        </fieldset>
      )}

      {saveError && (
        <p role="alert" className="flex items-center gap-2 rounded-control bg-danger-tint px-4 py-3 text-sm font-medium text-danger">
          <Icon name="alert" size={18} />
          {saveError}
        </p>
      )}

      <Button
        type="submit"
        size="lg"
        block
        disabled={!canContinue || saving}
        iconAfter={step === TOTAL ? (saving ? undefined : "check") : "arrow-right"}
      >
        {step === TOTAL ? (saving ? "Saving…" : "Make my plan") : "Next"}
      </Button>
    </form>
  );
}

export function EaterOnboardingFlow() {
  return (
    <RequireSession
      allow={(u) =>
        // While the onboarding routes are mocked, let any signed-in person
        // walk through the flow for testing.
        !LIVE.onboardingEater || (u.role === "eater" && u.needsOnboarding)
      }
    >
      {(user) => <Flow user={user} />}
    </RequireSession>
  );
}
