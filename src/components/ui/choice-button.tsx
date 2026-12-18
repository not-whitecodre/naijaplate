import type { ComponentProps } from "react";
import { cx } from "@/components/cx";
import { Icon, type IconName } from "@/components/icons";

// The vendor-side button: a big tap target with an icon over one word.
// Use inside a ChoiceGrid. `tone` colours the icon only, never the meaning alone.

type Tone = "neutral" | "ok" | "danger" | "primary";

const iconTone: Record<Tone, string> = {
  neutral: "bg-canvas text-ink",
  primary: "bg-primary-tint text-primary",
  ok: "bg-ok-tint text-ok",
  danger: "bg-danger-tint text-danger",
};

export function ChoiceButton({
  icon,
  tone = "neutral",
  selected,
  layout = "stack",
  className,
  children,
  type = "button",
  ...rest
}: {
  icon: IconName;
  tone?: Tone;
  selected?: boolean;
  /** stack: icon over word (grids). row: icon beside word (one-column lists). */
  layout?: "stack" | "row";
} & ComponentProps<"button">) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cx(
        "flex w-full items-center rounded-card border bg-surface text-[17px] font-medium text-ink transition-colors duration-150",
        layout === "stack" ? "min-h-26 flex-col justify-center gap-3 px-3 py-5" : "min-h-16 flex-row justify-start gap-3.5 px-4 py-3",
        selected
          ? "border-primary bg-primary-tint ring-1 ring-primary"
          : "border-line hover:border-primary active:border-primary",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...rest}
    >
      <span
        className={cx(
          "grid size-10 place-items-center rounded-full",
          selected ? "bg-primary text-white" : iconTone[tone],
        )}
      >
        <Icon name={selected ? "check" : icon} size={22} />
      </span>
      <span className={layout === "stack" ? "leading-tight whitespace-nowrap" : "min-w-0 text-left leading-snug whitespace-normal"}>{children}</span>
    </button>
  );
}

export function ChoiceGrid({
  columns = 2,
  className,
  ...rest
}: { columns?: 1 | 2 } & ComponentProps<"div">) {
  return (
    <div
      className={cx("grid gap-4", columns === 2 ? "grid-cols-2" : "grid-cols-1", className)}
      {...rest}
    />
  );
}
