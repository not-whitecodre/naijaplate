import { cx } from "@/components/cx";

const naira = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 });

// Money is whole naira everywhere. "₦4,000".
export function formatNaira(amount: number) {
  return `₦${naira.format(Math.round(amount))}`;
}

export function Price({
  amount,
  className,
  strike,
}: {
  amount: number;
  className?: string;
  strike?: boolean;
}) {
  return (
    <span
      className={cx(
        "font-semibold tabular-nums whitespace-nowrap",
        strike && "text-muted line-through",
        className,
      )}
    >
      {formatNaira(amount)}
    </span>
  );
}
