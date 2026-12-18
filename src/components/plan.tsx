import type { MealPlan, MealSlot, PlannedMeal } from "@/lib/contract";
import { cx } from "@/components/cx";
import { Icon, type IconName } from "@/components/icons";
import { AgentNote } from "@/components/agent-note";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { DishPhoto } from "@/components/vendor-photo";
import { Price, formatNaira } from "@/components/ui/price";
import { FoodGroupBar, FoodGroupTags } from "@/components/food-groups";

export const SLOTS: Record<MealSlot, { label: string; icon: IconName }> = {
  breakfast: { label: "Breakfast", icon: "sunrise" },
  lunch: { label: "Lunch", icon: "sun" },
  dinner: { label: "Dinner", icon: "moon" },
  snack: { label: "Snack", icon: "snack" },
};

/** One meal of the day. Facts (items, prices) are plain; the reason is the agent's. */
export function MealCard({ meal }: { meal: PlannedMeal }) {
  const slot = SLOTS[meal.slot];
  const fromHome = meal.source === "home";
  return (
    <Card
      as="article"
      className={cx("flex flex-col gap-5", meal.changeNote && "border-warn/40")}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-tint text-primary">
            <Icon name={slot.icon} size={20} />
          </span>
          <div className="min-w-0">
            <h3 className="text-lg leading-tight font-medium">{slot.label}</h3>
            <p className="flex items-center gap-1 truncate text-sm text-muted">
              <Icon name={fromHome ? "home" : "store"} size={15} />
              <span className="truncate">
                {fromHome ? "Cook at home" : meal.vendorName}
              </span>
            </p>
          </div>
        </div>
        <Price amount={meal.costNgn} className="pt-1 text-lg" />
      </header>

      {meal.changeNote && (
        <p className="flex items-start gap-2 rounded-control bg-warn-tint px-4 py-3 text-sm font-medium text-warn">
          <Icon name="refresh" size={17} className="mt-px" />
          <span>Changed: {meal.changeNote}</span>
        </p>
      )}

      <ul className="flex flex-col divide-y divide-line">
        {meal.items.map((item) => (
          <li key={item.name} className="flex gap-3 py-3 first:pt-0 last:pb-0">
            <DishPhoto
              url={item.imageUrl}
              name={item.name}
              className="size-12 shrink-0"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0">
                  <span
                    className={
                      item.availableNow
                        ? "font-medium"
                        : "font-medium text-muted line-through"
                    }
                  >
                    {item.name}
                  </span>
                  {item.portion && (
                    <span className="text-sm text-muted">
                      {" "}
                      · {item.portion}
                    </span>
                  )}
                </span>
                <Price
                  amount={item.priceNgn}
                  className="text-sm font-medium text-muted"
                />
              </div>
              {!item.availableNow && (
                <Badge tone="danger" icon="x" className="self-start">
                  Sold out since this plan was made
                </Badge>
              )}
              <FoodGroupTags groups={item.groups} />
            </div>
          </li>
        ))}
      </ul>

      <AgentNote compact>{meal.reason}</AgentNote>

      {meal.confirmWithVendor && (
        <Badge tone="warn" icon="alert" className="self-start">
          Confirm with the vendor
        </Badge>
      )}
    </Card>
  );
}

/** Total against the daily budget. Never claims savings. */
export function BudgetMeter({
  total,
  budget,
}: {
  total: number;
  budget: number;
}) {
  const over = total > budget;
  const pct = Math.min(100, Math.round((total / Math.max(budget, 1)) * 100));
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">Today&apos;s total</p>
          <p className="font-display text-3xl leading-none font-medium tabular-nums">
            {formatNaira(total)}
          </p>
        </div>
        <p className="text-right text-sm text-muted">
          of{" "}
          <span className="font-medium text-ink tabular-nums">
            {formatNaira(budget)}
          </span>{" "}
          budget
        </p>
      </div>
      <div
        role="meter"
        aria-label="Spent against daily budget"
        aria-valuemin={0}
        aria-valuemax={budget}
        aria-valuenow={total}
        aria-valuetext={`${formatNaira(total)} of ${formatNaira(budget)}`}
        className="h-2 overflow-hidden rounded-full bg-canvas ring-1 ring-line ring-inset"
      >
        <div
          className={cx(
            "h-full rounded-full",
            over ? "bg-danger" : "bg-primary",
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p
        className={cx(
          "flex items-center gap-1.5 text-sm font-medium",
          over ? "text-danger" : "text-ok",
        )}
      >
        <Icon name={over ? "alert" : "check"} size={16} />
        {over
          ? `${formatNaira(total - budget)} over budget`
          : `Within budget, ${formatNaira(budget - total)} left`}
      </p>
    </div>
  );
}

/** The day at a glance: budget, groups, and the agent's own report. */
export function DaySummary({ plan }: { plan: MealPlan }) {
  return (
    <Card
      as="section"
      aria-label="Today at a glance"
      className="flex flex-col gap-7"
    >
      <BudgetMeter total={plan.totalCostNgn} budget={plan.budgetNgn} />
      <FoodGroupBar covered={plan.groupsCovered} />
      <AgentNote title="How balanced is today">{plan.balanceReport}</AgentNote>
      {plan.missing && (
        <AgentNote title="What today lacks">{plan.missing}</AgentNote>
      )}
      {plan.stretchSuggestion && (
        <AgentNote title="If you can spend a little more">
          {plan.stretchSuggestion}
        </AgentNote>
      )}
    </Card>
  );
}
