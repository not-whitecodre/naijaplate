"use client";

/*
  The eater's stable settings as controlled inputs, shared by the
  onboarding steps and the profile screen.
*/

import { Icon } from "@/components/icons";
import type { Area, AvoidTag, EaterOnboarding, MealSlot } from "@/lib/contract";
import { cx } from "@/components/cx";
import { SLOTS } from "@/components/plan";
import { ChoiceButton, ChoiceGrid } from "@/components/ui/choice-button";
import { TextField } from "@/components/ui/field";
import { formatNaira } from "@/components/ui/price";

export const BUDGET_MIN = 300;
export const BUDGET_MAX = 100_000;
export const QUICK_BUDGETS = [1500, 2500, 4000];
export const MEALS: MealSlot[] = ["breakfast", "lunch", "dinner", "snack"];
export const AVOIDS: { id: AvoidTag; label: string }[] = [
  { id: "fish", label: "Fish" },
  { id: "egg", label: "Egg" },
  { id: "meat", label: "Meat" },
  { id: "milk", label: "Milk" },
  { id: "groundnut", label: "Groundnut" },
];
export const COOKING: { id: EaterOnboarding["homeCooking"]; label: string }[] = [
  { id: "never", label: "Never" },
  { id: "sometimes", label: "Sometimes" },
  { id: "often", label: "Often" },
];

export function toggle<T>(list: T[], item: T) {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export function parseBudget(text: string) {
  const n = Number(text.replace(/[^\d]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

export function budgetError(text: string) {
  const n = parseBudget(text);
  return text && (n < BUDGET_MIN || n > BUDGET_MAX)
    ? `Enter an amount between ${formatNaira(BUDGET_MIN)} and ${formatNaira(BUDGET_MAX)}.`
    : undefined;
}

/** Compact area tiles: name, and a quiet second line when we know how many vendors are there. */
export function AreaPicker({
  areas,
  value,
  onChange,
  counts,
}: {
  areas: Area[];
  value: string | null;
  onChange: (id: string) => void;
  counts?: Record<string, number>;
}) {
  return (
    <fieldset>
      <legend className="sr-only">Area</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {areas.map((a) => {
          const on = value === a.areaId;
          const n = counts?.[a.areaId];
          return (
            <button
              key={a.areaId}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(a.areaId)}
              className={cx(
                "relative flex min-h-14 flex-col items-start justify-center rounded-control border px-3.5 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                on ? "border-primary bg-primary-tint text-primary ring-1 ring-primary" : "border-line bg-surface text-ink hover:border-primary",
              )}
            >
              <span className="w-full truncate pr-5 text-[15px] font-medium">{a.name}</span>
              {n !== undefined && (
                <span className={cx("text-[13px]", on ? "text-primary/80" : "text-muted")}>
                  {n === 0 ? "No vendors yet" : `${n} ${n === 1 ? "vendor" : "vendors"}`}
                </span>
              )}
              {on && <Icon name="check" size={16} className="absolute top-1/2 right-3 -translate-y-1/2" />}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** An eater's landmark is private; a vendor's is shown on their shop page. Say which, where it's typed. */
export function LandmarkField({ value, onChange, vendor }: { value: string; onChange: (v: string) => void; vendor?: boolean }) {
  return (
    <TextField
      label={vendor ? "Nearest place people know (optional)" : "A place people know near you (optional)"}
      hint={
        vendor
          ? "For example, a junction, school or market. People looking for food see this on your shop page."
          : "For example, a junction, school or market. Only used to work out walking time. Never shown to vendors."
      }
      value={value}
      onChange={(e) => onChange(e.target.value)}
      maxLength={120}
      autoComplete="off"
    />
  );
}

export function BudgetField({ text, onText }: { text: string; onText: (t: string) => void }) {
  const budget = parseBudget(text);
  return (
    <div className="flex flex-col gap-6">
      <TextField
        label="Daily food budget"
        prefix="₦"
        inputMode="numeric"
        autoComplete="off"
        placeholder="2,500"
        value={text}
        onChange={(e) => onText(e.target.value === "" ? "" : parseBudget(e.target.value).toLocaleString("en-NG"))}
        error={budgetError(text)}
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
              onClick={() => onText(b.toLocaleString("en-NG"))}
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
  );
}

export function MealsPicker({ value, onChange }: { value: MealSlot[]; onChange: (v: MealSlot[]) => void }) {
  return (
    <fieldset>
      <legend className="sr-only">Meals you eat</legend>
      <ChoiceGrid>
        {MEALS.map((m) => (
          <ChoiceButton key={m} icon={SLOTS[m].icon} tone="primary" selected={value.includes(m)} onClick={() => onChange(toggle(value, m))}>
            {SLOTS[m].label}
          </ChoiceButton>
        ))}
      </ChoiceGrid>
    </fieldset>
  );
}

export function CookingPicker({
  meals,
  cooking,
  onCooking,
  cookSlots,
  onCookSlots,
}: {
  meals: MealSlot[];
  cooking: EaterOnboarding["homeCooking"] | null;
  onCooking: (c: EaterOnboarding["homeCooking"]) => void;
  cookSlots: MealSlot[];
  onCookSlots: (v: MealSlot[]) => void;
}) {
  return (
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
              onClick={() => onCooking(c.id)}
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
              <ChoiceButton key={m} icon={SLOTS[m].icon} tone="primary" selected={cookSlots.includes(m)} onClick={() => onCookSlots(toggle(cookSlots, m))}>
                {SLOTS[m].label}
              </ChoiceButton>
            ))}
          </ChoiceGrid>
        </fieldset>
      )}
    </div>
  );
}

export function AvoidsPicker({
  avoids,
  nothing,
  onChange,
}: {
  avoids: AvoidTag[];
  nothing: boolean;
  onChange: (avoids: AvoidTag[], nothing: boolean) => void;
}) {
  return (
    <fieldset>
      <legend className="sr-only">Foods you avoid</legend>
      <ChoiceGrid>
        {AVOIDS.map((a) => (
          <ChoiceButton key={a.id} icon="x" tone="danger" selected={avoids.includes(a.id)} onClick={() => onChange(toggle(avoids, a.id), false)}>
            {a.label}
          </ChoiceButton>
        ))}
        <ChoiceButton icon="check" tone="ok" selected={nothing} onClick={() => onChange([], !nothing)}>
          Nothing
        </ChoiceButton>
      </ChoiceGrid>
    </fieldset>
  );
}
