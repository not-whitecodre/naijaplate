import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";

/** One big "Available / Sold out" switch for a dish. Off means sold out for today only. */
export function AvailabilitySwitch({
  name,
  on,
  saving,
  disabled,
  onToggle,
}: {
  name: string;
  on: boolean;
  saving?: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={`${name} available today`}
      disabled={disabled}
      onClick={onToggle}
      className={cx(
        "flex min-h-12 shrink-0 items-center gap-2.5 rounded-full border py-1.5 pr-4 pl-1.5 text-sm font-medium whitespace-nowrap transition-colors disabled:opacity-60",
        on ? "border-ok/30 bg-ok-tint text-ok" : "border-danger/30 bg-danger-tint text-danger",
      )}
    >
      <span aria-hidden className={cx("grid size-8 place-items-center rounded-full bg-surface", saving && "animate-pulse motion-reduce:animate-none")}>
        <Icon name={on ? "check" : "x"} size={16} />
      </span>
      {saving ? "Saving…" : on ? "Available" : "Sold out"}
    </button>
  );
}
