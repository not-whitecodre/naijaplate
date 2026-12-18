import { cx } from "@/components/cx";

// Loading placeholder. The pulse stops when reduced motion is on.
export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cx("block animate-pulse rounded-lg bg-line motion-reduce:animate-none", className)}
    />
  );
}

export function LoadingCard({ label = "Loading" }: { label?: string }) {
  return (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4"
    >
      <span className="sr-only">{label}</span>
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}
