"use client";

/*
  The eater's stable settings as controlled inputs, shared by the
  onboarding steps and the profile screen.
*/

import { Icon } from "@/components/icons";
import { AVOID_TAGS, type Area, type AvoidTag, type EaterOnboarding, type MealSlot } from "@/lib/contract";
import { AVOID_SHORT, AvoidWord } from "@/lib/avoid";
import { ChipInput } from "@/components/menu-builder/chip-input";
import { useId, useMemo, useState } from "react";
import { PlaceSearch } from "@/components/location/shop-location";
import { readJson } from "@/components/session";
import { cx } from "@/components/cx";
import { SLOTS } from "@/components/plan";
import { ChoiceButton, ChoiceGrid } from "@/components/ui/choice-button";
import { TextField } from "@/components/ui/field";
import { formatNaira } from "@/components/ui/price";

export const BUDGET_MIN = 300;
export const BUDGET_MAX = 100_000;
export const QUICK_BUDGETS = [1500, 2500, 4000];
export const MEALS: MealSlot[] = ["breakfast", "lunch", "dinner", "snack"];
export const AVOIDS: { id: AvoidTag; label: string }[] = AVOID_TAGS.map((id) => ({ id, label: AVOID_SHORT[id] }));
export const AVOID_OTHER_MAX = 8;

/** "Fish, Egg, okra": the chosen tags, then the eater's own words. */
export function avoidText(tags: AvoidTag[], other: string[] = []) {
  const all = [...tags.map((t) => AVOID_SHORT[t] ?? t), ...other];
  return all.length ? all.join(", ") : "Nothing";
}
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

// Shown first, in this order, when they exist in the list.
const POPULAR = ["Tanke", "Fate", "GRA", "Sango", "Adewole", "Oja-Oba", "UNILORIN"];
const fold = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
  Pick an area from a growing list: type to filter, popular areas first, then
  everything A to Z in a short scrolling list. No native select, so it reads
  the same on every phone.
*/
export function AreaPicker({
  areas,
  value,
  onChange,
  counts,
  onPlace,
  collapse = true,
}: {
  /** false where picking moves on at once (setup), so the list stays open on the way back. */
  collapse?: boolean;
  areas: Area[];
  value: string | null;
  onChange: (id: string) => void;
  counts?: Record<string, number>;
  /** "My place isn't listed": called with the place name, to prefill the landmark field. */
  onPlace?: (name: string) => void;
}) {
  const id = useId();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(!value || !collapse);
  const [custom, setCustom] = useState(false);
  const [near, setNear] = useState<string | null>(null);
  const [lookup, setLookup] = useState<{ kind: "idle" } | { kind: "busy"; name: string } | { kind: "error"; text: string }>({ kind: "idle" });

  function pick(areaId: string) {
    setNear(null);
    setOpen(!collapse);
    setCustom(false);
    setQ("");
    onChange(areaId);
  }

  // Only the nearest area comes back; the point itself is not stored anywhere.
  async function fromPlace(p: { name: string; lat: number; lng: number }) {
    setLookup({ kind: "busy", name: p.name });
    try {
      const a = await fetch(`/api/places/area?lat=${p.lat}&lng=${p.lng}`).then((r) => readJson<Area>(r));
      setLookup({ kind: "idle" });
      pick(a.areaId);
      setNear(p.name);
      onPlace?.(p.name);
    } catch (err) {
      const status = (err as { status?: number }).status;
      setLookup({
        kind: "error",
        text:
          err instanceof Error && status && status < 500
            ? err.message
            : "We couldn't look that place up just now. Choose the closest area from the list.",
      });
    }
  }
  const sorted = useMemo(() => [...areas].sort((a, b) => a.name.localeCompare(b.name)), [areas]);
  const popular = useMemo(
    () => POPULAR.map((n) => areas.find((a) => fold(a.name) === fold(n))).filter((a): a is Area => !!a),
    [areas],
  );
  const query = fold(q);
  const matches = query ? sorted.filter((a) => fold(a.name).includes(query)) : sorted;
  const chosen = areas.find((a) => a.areaId === value);
  const few = areas.length <= 8; // a short list needs no search or popular row

  const note = (a: Area, on: boolean) => {
    const n = counts?.[a.areaId];
    if (n === undefined) return null;
    return (
      <span className={cx("shrink-0 text-[13px]", on ? "text-primary/80" : "text-muted")}>
        {n === 0 ? "No vendors yet" : `${n} ${n === 1 ? "vendor" : "vendors"}`}
      </span>
    );
  };

  // Chosen: one quiet row, so the rest of the form stays close.
  if (chosen && !open && !few) {
    return (
      <div className="flex min-h-14 items-center gap-3 rounded-control border border-primary bg-primary-tint px-4 py-2" aria-live="polite">
        <Icon name="check" size={18} className="shrink-0 text-primary" />
        <p className="min-w-0 flex-1 text-[15px] leading-snug">
          <span className="font-medium text-primary">{chosen.name}</span>
          {near && <span className="block truncate text-[13px] text-muted">From “{near}”</span>}
        </p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="-mr-2 inline-flex h-11 shrink-0 items-center rounded-control px-3 text-sm font-medium text-primary hover:bg-surface"
        >
          Change
        </button>
      </div>
    );
  }

  if (custom) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-[15px] text-muted">Search for a street, school or market near you. We only use it to find the nearest area.</p>
        <PlaceSearch
          autoFocus
          onPick={(p) => void fromPlace(p)}
          placeholder="Search a place in Ilorin"
          failedText="Search isn't working right now. Choose the closest area from the list."
          emptyText="No places found. Try another name, or choose the closest area."
        />
        {lookup.kind === "busy" && (
          <p role="status" className="text-sm text-muted">
            Finding the area for {lookup.name}…
          </p>
        )}
        {lookup.kind === "error" && (
          <p role="alert" className="flex items-start gap-2 rounded-control bg-warn-tint px-4 py-3 text-sm font-medium text-warn">
            <Icon name="info" size={18} className="mt-px shrink-0" />
            {lookup.text}
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            setCustom(false);
            setLookup({ kind: "idle" });
          }}
          className="-ml-2 inline-flex h-11 items-center gap-1.5 self-start rounded-control px-2 text-sm font-medium text-primary hover:bg-primary-tint"
        >
          <Icon name="arrow-left" size={16} />
          Back to the list
        </button>
      </div>
    );
  }

  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="sr-only">Area</legend>
      {!few && (
        <div className="relative">
          <label htmlFor={id} className="sr-only">
            Search areas
          </label>
          <Icon name="search" size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
          <input
            id={id}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Search ${areas.length} areas`}
            autoComplete="off"
            enterKeyHint="search"
            className="h-12 w-full rounded-control border border-line-strong bg-surface pr-3 pl-10 text-base placeholder:text-muted/70 focus:border-primary focus:outline-none"
          />
        </div>
      )}

      {!few && !query && popular.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-muted">Popular</p>
          <div className="flex flex-wrap gap-2">
            {popular.map((a) => {
              const on = value === a.areaId;
              return (
                <button
                  key={a.areaId}
                  type="button"
                  aria-pressed={on}
                  onClick={() => pick(a.areaId)}
                  className={cx(
                    "inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-[15px] font-medium transition-colors lg:h-10",
                    on ? "border-primary bg-primary-tint text-primary ring-1 ring-primary" : "border-line bg-surface text-ink hover:border-primary",
                  )}
                >
                  {on && <Icon name="check" size={14} />}
                  {a.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {!few && <p className="text-sm font-medium text-muted">{query ? `Matching “${q.trim()}”` : "All areas, A to Z"}</p>}
        {matches.length === 0 ? (
          <p className="rounded-control border border-dashed border-line-strong px-4 py-4 text-[15px] text-muted">
            No area called “{q.trim()}” yet. Pick the nearest one you know.
          </p>
        ) : (
          <ul
            className={cx(
              "overflow-y-auto overscroll-contain rounded-control border border-line bg-surface",
              !few && "max-h-[18.5rem]",
            )}
          >
            {matches.map((a) => {
              const on = value === a.areaId;
              return (
                <li key={a.areaId} className="border-b border-line last:border-0">
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => pick(a.areaId)}
                    className={cx(
                      "flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left text-[15px] transition-colors",
                      on ? "bg-primary-tint font-medium text-primary" : "text-ink hover:bg-canvas",
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">{a.name}</span>
                    {note(a, on)}
                    <span className="grid size-5 shrink-0 place-items-center">{on && <Icon name="check" size={16} />}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-4">
        <button
          type="button"
          onClick={() => setCustom(true)}
          className="-ml-2 inline-flex h-11 items-center rounded-control px-2 text-sm font-medium text-primary hover:bg-primary-tint"
        >
          My place isn&apos;t listed
        </button>
        {chosen && !few && collapse && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="inline-flex h-11 items-center rounded-control px-2 text-sm font-medium text-muted hover:text-ink"
          >
            Keep {chosen.name}
          </button>
        )}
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

function listMeals(meals: MealSlot[]) {
  const names = meals.map((m) => SLOTS[m].label.toLowerCase());
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0] ?? "no meals yet";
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
          <legend className="mb-1 font-display text-xl font-medium">Which of those could you cook?</legend>
          <p className="mb-3 text-[15px] text-muted">
            You said you eat {listMeals(meals)}. Pick the ones you could make yourself. We plan the rest from vendors near you.
          </p>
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

/** One avoid word typed by the eater, checked by the same rule as the server. */
function checkWord(raw: string): { ok: true; value: string } | { ok: false; error: string } {
  const r = AvoidWord.safeParse(raw);
  return r.success ? { ok: true, value: r.data } : { ok: false, error: r.error.issues[0]?.message ?? "Use short words, like okra or pork rind." };
}

/**
  Foods to avoid: compact pills (they size to their words, so long names like
  "Crayfish and shrimp" never wrap at 320 px), "Nothing", and the eater's own words.
*/
export function AvoidsPicker({
  avoids,
  other,
  nothing,
  onChange,
}: {
  avoids: AvoidTag[];
  other: string[];
  nothing: boolean;
  onChange: (avoids: AvoidTag[], other: string[], nothing: boolean) => void;
}) {
  const pill = (on: boolean) =>
    cx(
      "inline-flex h-11 items-center gap-1.5 rounded-full border px-3.5 text-[15px] font-medium whitespace-nowrap transition-colors lg:h-10",
      on ? "border-primary bg-primary-tint text-primary ring-1 ring-primary" : "border-line bg-surface text-ink hover:border-primary",
    );
  return (
    <div className="flex flex-col gap-6">
      <fieldset>
        <legend className="sr-only">Foods you avoid</legend>
        <div className="flex flex-wrap gap-2">
          {AVOIDS.map((a) => {
            const on = avoids.includes(a.id);
            return (
              <button key={a.id} type="button" aria-pressed={on} className={pill(on)} onClick={() => onChange(toggle(avoids, a.id), other, false)}>
                <span aria-hidden className={cx("grid size-4 place-items-center", on ? "text-primary" : "text-danger")}>
                  <Icon name={on ? "check" : "x"} size={14} />
                </span>
                {a.label}
              </button>
            );
          })}
          <button type="button" aria-pressed={nothing} className={pill(nothing)} onClick={() => onChange([], [], !nothing)}>
            <span aria-hidden className={cx("grid size-4 place-items-center", nothing ? "text-primary" : "text-ok")}>
              <Icon name="check" size={14} />
            </span>
            Nothing
          </button>
        </div>
      </fieldset>
      <ChipInput
        label="Anything else?"
        hint="Short words only, for example okra or pork rind. Press Enter after each one."
        values={other}
        onChange={(v) => onChange(avoids, v, false)}
        max={AVOID_OTHER_MAX}
        check={checkWord}
        placeholder="Type a food"
      />
    </div>
  );
}
