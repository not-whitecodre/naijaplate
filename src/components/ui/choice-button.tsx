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
  className,
  children,
  type = "button",
  ...rest
}: {
  icon: IconName;
  tone?: Tone;
  selected?: boolean;
} & ComponentProps<"button">) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cx(
        "flex min-h-28 w-full flex-col items-center justify-center gap-2.5 rounded-card border-2 bg-surface px-3 py-4 text-lg font-semibold text-ink transition-colors duration-150",
        selected
          ? "border-primary bg-primary-tint"
          : "border-line hover:border-primary active:border-primary",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...rest}
    >
      <span
        className={cx(
          "grid size-12 place-items-center rounded-full",
          selected ? "bg-primary text-white" : iconTone[tone],
        )}
      >
        <Icon name={selected ? "check" : icon} size={26} />
      </span>
      <span className="leading-tight">{children}</span>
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
      className={cx("grid gap-3", columns === 2 ? "grid-cols-2" : "grid-cols-1", className)}
      {...rest}
    />
  );
}
