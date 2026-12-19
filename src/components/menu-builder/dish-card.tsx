"use client";

import { WriteForMe } from "./write-for-me";
import { useEffect, useId, useRef } from "react";
import type { IntakeItem, MealSlot } from "@/lib/contract";
import { cx } from "@/components/cx";
import { FoodGroupTags } from "@/components/food-groups";
import { Icon } from "@/components/icons";
import { SLOTS } from "@/components/plan";
import { Badge } from "@/components/ui/badge";
import { TextArea, TextField } from "@/components/ui/field";
import { ChipInput } from "./chip-input";

/* One dish as the vendor fills it in. Price, portion, description and ingredients are the vendor's own. */

export type DishCardData = {
  key: number;
  name: string;
  price: string;
  portion: string;
  description: string;
  ingredients: string[];
  photo: File | null;
  preview: string | null;
  /** The agent's tags once the menu has been checked. */
  agent: IntakeItem | null;
  mealSlots: MealSlot[];
  removed: boolean;
};

export const PRICE_MIN = 50;
export const PRICE_MAX = 1_000_000;
export const DESC_MAX = 300;

export const priceOf = (c: DishCardData) => Number(c.price.replace(/[^\d]/g, ""));
export const isBlank = (c: DishCardData) => !c.name.trim() && !c.price.trim() && !c.description.trim() && c.ingredients.length === 0 && !c.photo;
export function cardProblem(c: DishCardData) {
  if (!c.name.trim()) return "Add the dish name.";
  const p = priceOf(c);
  if (!p) return "Add a price in naira.";
  if (p < PRICE_MIN || p > PRICE_MAX) return `Price must be between ₦${PRICE_MIN} and ₦1,000,000.`;
  return null;
}

let seq = 0;
export function newCard(patch: Partial<DishCardData> = {}): DishCardData {
  return { key: ++seq, name: "", price: "", portion: "", description: "", ingredients: [], photo: null, preview: null, agent: null, mealSlots: [], removed: false, ...patch };
}

const SLOT_ORDER: MealSlot[] = ["breakfast", "lunch", "dinner", "snack"];

/** Meal times as toggle chips; at least one stays on. */
export function MealSlotChips({ value, onChange }: { value: MealSlot[]; onChange: (v: MealSlot[]) => void }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium text-ink">When people eat it</legend>
      <div className="flex flex-wrap gap-2">
        {SLOT_ORDER.map((s) => {
          const on = value.includes(s);
          return (
            <button
              key={s}
              type="button"
              aria-pressed={on}
              onClick={() => {
                if (on && value.length === 1) return;
                onChange(on ? value.filter((x) => x !== s) : SLOT_ORDER.filter((x) => x === s || value.includes(x)));
              }}
              className={cx(
                "inline-flex h-11 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium lg:h-10",
                on ? "border-primary bg-primary-tint text-primary" : "border-line-strong bg-surface text-ink hover:border-primary",
              )}
            >
              {on && <Icon name="check" size={14} />}
              {SLOTS[s].label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** A photo held in the browser until the dish is saved. */
function HeldPhoto({ card, onChange }: { card: DishCardData; onChange: (patch: Partial<DishCardData>) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const preview = card.preview;
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);
  return (
    <div className="flex items-center gap-3">
      <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-control bg-canvas text-muted">
        {/* eslint-disable-next-line @next/next/no-img-element -- a local preview (blob URL) */}
        {preview ? <img src={preview} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <Icon name="plate" size={22} />}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onChange({ photo: f, preview: URL.createObjectURL(f) });
          e.target.value = "";
        }}
      />
      <div className="flex flex-wrap gap-1">
        <button type="button" onClick={() => input.current?.click()} className="-ml-2 inline-flex h-11 items-center gap-1.5 rounded-control px-2 text-sm font-medium text-primary hover:bg-primary-tint">
          <Icon name={preview ? "refresh" : "plus"} size={16} />
          {preview ? "Change photo" : "Add a photo"}
        </button>
        {preview && (
          <button type="button" onClick={() => onChange({ photo: null, preview: null })} className="inline-flex h-11 items-center gap-1.5 rounded-control px-2 text-sm font-medium text-danger hover:bg-danger-tint">
            <Icon name="x" size={16} />
            Remove
          </button>
        )}
      </div>
    </div>
  );
}

export function DishCard({
  card,
  index,
  review,
  showErrors,
  onChange,
  onRemove,
  canRemove = true,
}: {
  card: DishCardData;
  index: number;
  review?: boolean;
  showErrors?: boolean;
  onChange: (patch: Partial<DishCardData>) => void;
  onRemove: () => void;
  canRemove?: boolean;
}) {
  const id = useId();
  const problem = showErrors && !isBlank(card) ? cardProblem(card) : null;
  const title = card.name.trim() || `Dish ${index + 1}`;

  if (card.removed) {
    return (
      <li className="flex items-center justify-between gap-3 rounded-card border border-dashed border-line-strong px-5 py-3">
        <span className="truncate text-muted line-through">{title}</span>
        <button type="button" onClick={() => onChange({ removed: false })} className="inline-flex h-10 items-center rounded-control px-3 text-sm font-medium text-primary hover:bg-primary-tint">
          Undo
        </button>
      </li>
    );
  }

  return (
    <li aria-labelledby={`${id}-t`} className={cx("np-rise flex flex-col gap-4 rounded-card border bg-surface p-4 sm:p-5", problem ? "border-danger/50" : "border-line")}>
      <div className="flex items-center justify-between gap-3">
        <h3 id={`${id}-t`} className="min-w-0 truncate font-sans text-base font-semibold">
          {title}
        </h3>
        {canRemove && (
          <button type="button" onClick={onRemove} className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-danger-tint hover:text-danger">
            <Icon name="x" size={18} />
            <span className="sr-only">Remove {title}</span>
          </button>
        )}
      </div>

      <HeldPhoto card={card} onChange={onChange} />

      <TextField label="Name" value={card.name} onChange={(e) => onChange({ name: e.target.value })} maxLength={80} placeholder="Jollof rice" autoComplete="off" />
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Price"
          prefix="₦"
          inputMode="numeric"
          value={card.price}
          onChange={(e) => onChange({ price: e.target.value.replace(/[^\d]/g, "").slice(0, 7) })}
          placeholder="1200"
          className="tabular-nums"
        />
        <TextField label="Portion (optional)" value={card.portion} onChange={(e) => onChange({ portion: e.target.value })} maxLength={40} placeholder="1 plate" />
      </div>
      <TextArea
        label="Description (optional)"
        hint={`${card.description.length} of ${DESC_MAX}. What people should know: how it's cooked, what comes with it.`}
        rows={2}
        value={card.description}
        onChange={(e) => onChange({ description: e.target.value.slice(0, DESC_MAX) })}
        maxLength={DESC_MAX}
        placeholder="Smoky party jollof, served with fried plantain"
      />
      <WriteForMe
        name={card.name}
        ingredients={card.ingredients}
        portion={card.portion}
        current={card.description}
        max={DESC_MAX}
        onUse={(description) => onChange({ description })}
      />
      <ChipInput
        label="Main ingredients (optional)"
        hint="Type one, then press Enter or a comma."
        values={card.ingredients}
        onChange={(ingredients) => onChange({ ingredients })}
        placeholder="rice, tomato, pepper"
      />

      {review && card.agent && (
        <div className="flex flex-col gap-3 border-t border-line pt-4">
          <MealSlotChips value={card.mealSlots} onChange={(mealSlots) => onChange({ mealSlots })} />
          <div className="flex flex-wrap items-center gap-2">
            <FoodGroupTags groups={card.agent.groups} />
            {card.agent.dishId === null && (
              <Badge tone="agent" icon="spark">
                Tagged by the agent
              </Badge>
            )}
          </div>
        </div>
      )}

      {problem && (
        <p role="alert" className="flex items-center gap-1.5 text-sm font-medium text-danger">
          <Icon name="alert" size={16} />
          {problem}
        </p>
      )}
    </li>
  );
}
