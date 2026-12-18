import type { ReactNode } from "react";
import type { IntakeItem } from "@/lib/contract";
import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";
import { FoodGroupTags } from "@/components/food-groups";
import { Price } from "@/components/ui/price";

/*
  Vendor screens: one question per screen, big type, big buttons,
  the step count in words. No map, no pin, no long forms.
*/

export function StepCount({ step, total }: { step: number; total: number }) {
  return (
    <div className="flex items-center gap-3">
      <ol className="flex gap-1.5" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <li
            key={i}
            className={cx(
              "h-1.5 rounded-full transition-all duration-300",
              i + 1 < step && "w-4 bg-primary",
              i + 1 === step && "w-8 bg-primary",
              i + 1 > step && "w-4 bg-line-strong",
            )}
          />
        ))}
      </ol>
      <p className="text-sm font-medium text-muted">
        Step {step} of {total}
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
    <section className="flex flex-col gap-6">
      {step && total && <StepCount step={step} total={total} />}
      <div className="flex flex-col gap-2">
        {eyebrow}
        <Heading className="text-[28px] leading-[1.15] font-semibold">{question}</Heading>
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
        <li key={`${item.displayName}-${i}`} className="flex flex-col gap-2 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-lg leading-tight font-semibold">{item.displayName}</p>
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
