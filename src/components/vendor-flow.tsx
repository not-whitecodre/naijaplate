import type { ReactNode } from "react";
import { TextField } from "@/components/ui/field";
import { VendorTypeOther } from "@/lib/vendor-type";
import type { IntakeItem, VendorType } from "@/lib/contract";
import { cx } from "@/components/cx";
import { Icon, type IconName } from "@/components/icons";
import { FoodGroupTags } from "@/components/food-groups";
import { Price } from "@/components/ui/price";

/*
  Vendor screens: one question per screen, big type, big buttons,
  the step count in words. No map, no pin, no long forms.
*/

/** "Step 2 of 4 · Location": the current section's bar fills by how far into it you are. */
export function StepCount({ step, total, label, part = 1 }: { step: number; total: number; label?: string; part?: number }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <ol className="flex shrink-0 gap-1.5" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <li key={i} className={cx("h-1.5 overflow-hidden rounded-full bg-line-strong transition-all duration-300", i + 1 === step ? "w-10" : "w-4")}>
            <span
              className="block h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: i + 1 < step ? "100%" : i + 1 === step ? `${Math.round(Math.max(0.15, Math.min(1, part)) * 100)}%` : "0%" }}
            />
          </li>
        ))}
      </ol>
      <p className="min-w-0 truncate text-sm font-medium text-muted">
        Step {step} of {total}
        {/* At 320 px the bar, this line and Back share one row: the section name goes first. */}
        {label && <span className="max-[374px]:hidden"> · {label}</span>}
      </p>
    </div>
  );
}

export function QuestionScreen({
  step,
  total,
  eyebrow,
  question,
  help,
  children,
  footer,
  headingAs = "h1",
}: {
  step?: number;
  total?: number;
  eyebrow?: ReactNode;
  /** The one question this screen asks. Becomes the page's h1. */
  question: string;
  help?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** h1 on a real screen; lower when shown inside another page. */
  headingAs?: "h1" | "h2" | "h3";
}) {
  const Heading = headingAs;
  return (
    <section className="flex flex-col gap-8">
      {step && total && <StepCount step={step} total={total} />}
      <div className="flex flex-col gap-3">
        {eyebrow}
        <Heading className="w-full text-[28px] leading-[1.15] font-medium lg:text-[34px] text-pretty">{question}</Heading>
        {help && <p className="text-base text-muted">{help}</p>}
      </div>
      {children}
      {footer}
    </section>
  );
}

/** The agent's reading of a typed menu, line by line, for a Yes or a fix. */
export function ReadBackList({
  items,
  onFix,
}: {
  items: IntakeItem[];
  /** Render prop for each line's fix control (client screens pass a button). */
  onFix?: (item: IntakeItem, index: number) => ReactNode;
}) {
  return (
    <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface">
      {items.map((item, i) => (
        <li key={`${item.displayName}-${i}`} className="flex flex-col gap-3 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-lg leading-tight font-medium">{item.displayName}</p>
              {item.portion && <p className="text-sm text-muted">{item.portion}</p>}
            </div>
            <Price amount={item.priceNgn} className="text-lg" />
          </div>
          <FoodGroupTags groups={item.groups} />
          {item.dishId === null && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-warn">
              <Icon name="info" size={14} />
              New dish, not in our list yet
            </p>
          )}
          {onFix?.(item, i)}
        </li>
      ))}
    </ul>
  );
}

export const VENDOR_TYPES: { id: VendorType; label: string; icon: IconName }[] = [
  { id: "canteen", label: "Canteen", icon: "store" },
  { id: "street kitchen", label: "Street kitchen", icon: "snack" },
  { id: "grill stand", label: "Grill stand", icon: "sun" },
  { id: "fruit stall", label: "Fruit stall", icon: "list" },
  { id: "other", label: "Something else", icon: "plus" },
];

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Seven big day toggles, kept in week order. */
export function DaysPicker({ value, onChange, disabled }: { value: string[]; onChange: (days: string[]) => void; disabled?: boolean }) {
  return (
    <div role="group" aria-label="Open days" className="grid grid-cols-7 gap-1.5 sm:gap-2">
      {DAYS.map((d) => {
        const on = value.includes(d);
        return (
          <button
            key={d}
            type="button"
            aria-pressed={on}
            disabled={disabled}
            onClick={() => onChange(on ? value.filter((x) => x !== d) : DAYS.filter((x) => x === d || value.includes(x)))}
            className={cx(
              "flex h-11 min-w-0 items-center justify-center gap-1 rounded-control border text-[13px] font-medium transition-colors disabled:opacity-60 sm:text-[15px] lg:h-10",
              on ? "border-primary bg-primary-tint text-primary ring-1 ring-primary" : "border-line bg-surface text-muted hover:border-primary",
            )}
          >
            {/* Same slot in both states so toggling never moves anything; the slot hides when space is tight. */}
            <span aria-hidden className="hidden w-3.5 shrink-0 sm:inline-flex">{on && <Icon name="check" size={14} />}</span>
            {d}
          </button>
        );
      })}
    </div>
  );
}

/** The vendor's own word when they pick "Other". Optional; checked with the server's rule. */
export function otherTypeError(text: string): string | undefined {
  if (!text.trim()) return undefined;
  const r = VendorTypeOther.safeParse(text);
  return r.success ? undefined : (r.error.issues[0]?.message ?? "Use a short word or two, like buka or amala spot.");
}

export function OtherTypeField({ value, onChange, showError = true }: { value: string; onChange: (v: string) => void; showError?: boolean }) {
  return (
    <div className="np-in">
      <TextField
        label="What kind of place is it? (optional)"
        hint="A word or two, like buka or amala spot."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={30}
        autoComplete="off"
        error={showError ? otherTypeError(value) : undefined}
      />
    </div>
  );
}
