import type { FoodGroup } from "@/lib/contract";
import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";

// Order and words are fixed; colours only ever sit next to the word.
export const FOOD_GROUPS: { id: FoodGroup; label: string; swatch: string }[] = [
  { id: "staple", label: "Staple", swatch: "bg-fg-staple" },
  { id: "animal_protein", label: "Animal protein", swatch: "bg-fg-protein" },
  { id: "legume", label: "Legume", swatch: "bg-fg-legume" },
  { id: "vegetable", label: "Vegetable", swatch: "bg-fg-vegetable" },
  { id: "fruit", label: "Fruit", swatch: "bg-fg-fruit" },
];

export function foodGroupLabel(id: FoodGroup) {
  return FOOD_GROUPS.find((g) => g.id === id)?.label ?? id;
}

/*
  The day's coverage: five equal segments. Covered ones fill with their
  colour, missing ones are hatched, and every segment is labelled in
  words with a tick or a dash, so nothing depends on colour.
*/
export function FoodGroupBar({ covered }: { covered: FoodGroup[] }) {
  const count = FOOD_GROUPS.filter((g) => covered.includes(g.id)).length;
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold">Food groups today</span>
        <span className="text-sm text-muted tabular-nums">
          {count} of {FOOD_GROUPS.length} covered
        </span>
      </figcaption>
      <div className="flex h-3 gap-1" aria-hidden>
        {FOOD_GROUPS.map((g) => (
          <span
            key={g.id}
            className={cx(
              "flex-1 rounded-full",
              covered.includes(g.id) ? g.swatch : "fg-missing bg-canvas ring-1 ring-line-strong ring-inset",
            )}
          />
        ))}
      </div>
      <ul className="grid grid-cols-1 gap-x-4 gap-y-1.5 min-[360px]:grid-cols-2">
        {FOOD_GROUPS.map((g) => {
          const on = covered.includes(g.id);
          return (
            <li key={g.id} className="flex items-center gap-2 text-sm">
              <span className={cx("size-2.5 rounded-full", on ? g.swatch : "fg-missing ring-1 ring-line-strong")} />
              <span className={on ? "text-ink" : "text-muted"}>{g.label}</span>
              <span className="ml-auto flex items-center gap-1 text-xs font-semibold min-[360px]:ml-0">
                {on ? (
                  <span className="flex items-center gap-0.5 text-ok">
                    <Icon name="check" size={14} />
                    Covered
                  </span>
                ) : (
                  <span className="text-muted">Missing</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}

/** Small tags on a dish or menu line. */
export function FoodGroupTags({ groups, className }: { groups: FoodGroup[]; className?: string }) {
  if (groups.length === 0) return null;
  return (
    <ul className={cx("flex flex-wrap gap-1.5", className)} aria-label="Food groups">
      {FOOD_GROUPS.filter((g) => groups.includes(g.id)).map((g) => (
        <li
          key={g.id}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2 py-0.5 text-xs font-medium text-muted"
        >
          <span className={cx("size-2 rounded-full", g.swatch)} aria-hidden />
          {g.label}
        </li>
      ))}
    </ul>
  );
}
