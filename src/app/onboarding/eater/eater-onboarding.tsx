"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Area, AvoidTag, EaterOnboarding, MealSlot, SessionUser } from "@/lib/contract";
import { Icon } from "@/components/icons";
import { RequireSession } from "@/components/require-session";
import { readJson } from "@/components/session";
import { StepCount } from "@/components/vendor-flow";
import { Button } from "@/components/ui/button";
import { StateNotice } from "@/components/ui/notice";
import { Skeleton, StepSkeleton } from "@/components/ui/skeleton";
import { LIVE, saveEaterOnboarding } from "@/mocks/api";
import {
  AreaPicker,
  AvoidsPicker,
  BUDGET_MAX,
  BUDGET_MIN,
  BudgetField,
  CookingPicker,
  LandmarkField,
  MealsPicker,
  parseBudget,
} from "@/components/eater-fields";

const TOTAL = 5;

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
  const [avoidOther, setAvoidOther] = useState<string[]>([]);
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

  // Cook slots only make sense for meals they eat.
  const validCookSlots = cookSlots.filter((s) => meals.includes(s));

  const canContinue = [
    false,
    areaId !== null,
    budget >= BUDGET_MIN && budget <= BUDGET_MAX,
    meals.length > 0,
    cooking !== null && (cooking === "never" || validCookSlots.length > 0),
    avoidNothing || avoids.length > 0 || avoidOther.length > 0,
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
      avoidOther: avoidNothing ? [] : avoidOther,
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
    <form noValidate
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

      <div key={step} className="np-step flex flex-col gap-3">
        <h1 ref={headingRef} tabIndex={-1} className="text-[28px] leading-[1.15] font-medium lg:text-[34px] focus:outline-none">
          {step === 1 && user.displayName && !user.isSample ? `Hi ${user.displayName.split(/\s+/)[0]}. ` : ""}
          {questions[step].q}
        </h1>
        {questions[step].help && <p className="text-base text-muted">{questions[step].help}</p>}
      </div>

      {/* Step 1: area and an optional private landmark */}
      {step === 1 && (
        <div className="np-step flex flex-col gap-8">
          {areas.kind === "loading" && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="status">
              <span className="sr-only">Loading areas</span>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-14 rounded-control" />
              ))}
            </div>
          )}
          {areas.kind === "error" && (
            <StateNotice
              tone="danger"
              icon="offline"
              title="Couldn't load the areas"
              action={<Button variant="secondary" icon="refresh" onClick={() => void loadAreas()}>Try again</Button>}
            />
          )}
          {areas.kind === "ready" && <AreaPicker areas={areas.list} value={areaId} onChange={setAreaId} onPlace={setLandmark} />}
          <LandmarkField value={landmark} onChange={setLandmark} />
        </div>
      )}

      {/* Step 2: budget */}
      {step === 2 && <BudgetField text={budgetText} onText={setBudgetText} />}

      {/* Step 3: meals */}
      {step === 3 && <MealsPicker value={meals} onChange={setMeals} />}

      {/* Step 4: home cooking, then which meals */}
      {step === 4 && (
        <CookingPicker meals={meals} cooking={cooking} onCooking={setCooking} cookSlots={cookSlots} onCookSlots={setCookSlots} />
      )}

      {/* Step 5: foods to avoid */}
      {step === 5 && (
        <AvoidsPicker
          avoids={avoids}
          other={avoidOther}
          nothing={avoidNothing}
          onChange={(a, o, n) => {
            setAvoids(a);
            setAvoidOther(o);
            setAvoidNothing(n);
          }}
        />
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
        loading={saving}
        disabled={!canContinue}
        iconAfter={step === TOTAL ? "check" : "arrow-right"}
      >
        {step === TOTAL ? "Make my plan" : "Next"}
      </Button>
    </form>
  );
}

export function EaterOnboardingFlow() {
  return (
    <RequireSession
      fallback={<StepSkeleton label="Loading" />}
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
