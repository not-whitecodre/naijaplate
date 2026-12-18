import type { ReactNode } from "react";
import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";

/** A pill toggle for list filters (44px tall, pressed state in words for screen readers). */
export function FilterChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cx(
        "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors",
        on ? "border-primary bg-primary-tint text-primary" : "border-line bg-surface text-ink hover:border-primary",
      )}
    >
      {on && <Icon name="check" size={16} />}
      {children}
    </button>
  );
}
