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
      className="flex w-full flex-col gap-3 rounded-card border border-line bg-surface p-4"
    >
      <span className="sr-only">{label}</span>
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}

/*
  Skeletons shaped like the real content: same container width (they fill
  the page column, like the content does), same card layout, same rows.
*/

function Status({ label }: { label: string }) {
  if (!label) return null; // nested skeletons: the outer one announces
  return (
    <span className="sr-only" role="status">
      {label}
    </span>
  );
}

/** A bordered list of rows with a thumbnail (Menu, today's menu, a storefront menu). */
export function ListSkeleton({ rows = 4, label = "Loading", thumb = true }: { rows?: number; label?: string; thumb?: boolean }) {
  return (
    <div className="w-full">
      <Status label={label} />
      <ul aria-hidden className="flex w-full flex-col divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className="flex items-center gap-4 p-5">
            {thumb && <Skeleton className="size-14 shrink-0 rounded-control sm:size-16" />}
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-4 w-1/3" />
            </div>
            <Skeleton className="h-12 w-28 shrink-0 rounded-full" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A grid of vendor cards (market, around me). Pass the same grid classes as the real list. */
export function CardGridSkeleton({ count = 6, grid, cover = true, label = "Loading" }: { count?: number; grid: string; cover?: boolean; label?: string }) {
  return (
    <div className="w-full">
      <Status label={label} />
      <ul aria-hidden className={cx("grid w-full", grid)}>
        {Array.from({ length: count }, (_, i) => (
          <li key={i} className="flex flex-col overflow-hidden rounded-card border border-line bg-surface">
            {cover && <Skeleton className="aspect-[16/10] w-full rounded-none" />}
            <div className="flex flex-col gap-3 p-5">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Settings-style forms (Profile, Shop details): sections with a title and fields. */
export function FormSkeleton({ sections = 3, label = "Loading" }: { sections?: number; label?: string }) {
  return (
    <div className="flex w-full flex-col gap-8">
      <Status label={label} />
      {Array.from({ length: sections }, (_, i) => (
        <div key={i} aria-hidden className="flex w-full flex-col gap-4 border-t border-line pt-8 first:border-0 first:pt-0">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-2/3" />
          <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3">
            {[0, 1, 2].map((j) => (
              <Skeleton key={j} className="h-14 rounded-control" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** A one-question step (setup flows): progress, the question, three answers. */
export function StepSkeleton({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex w-full flex-col gap-8">
      <Status label={label} />
      <div aria-hidden className="flex items-center gap-3">
        <Skeleton className="h-1.5 w-28 rounded-full" />
        <Skeleton className="h-4 w-24" />
      </div>
      <div aria-hidden className="flex flex-col gap-3">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-2/3" />
      </div>
      <div aria-hidden className="flex flex-col gap-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-16 rounded-card" />
        ))}
      </div>
    </div>
  );
}

/** The storefront: cover, then details beside the menu on laptops. */
export function StorefrontSkeleton() {
  return (
    <div className="flex w-full flex-col gap-6 lg:gap-8">
      <Status label="Loading the menu" />
      <Skeleton className="aspect-[2/1] w-full rounded-card sm:aspect-[3/1] lg:aspect-[4/1]" />
      <div aria-hidden className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)] xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:gap-10">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-6 w-28 rounded-full" />
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-28 rounded-card" />
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-6 w-36" />
          <ListSkeleton rows={4} label="" />
        </div>
      </div>
    </div>
  );
}

/** Page heading plus content, for a whole app page while the session is checked. */
export function PageSkeleton({ children, label = "Loading" }: { children?: React.ReactNode; label?: string }) {
  return (
    <div className="flex w-full flex-col gap-6">
      <Status label={label} />
      <div aria-hidden className="flex flex-col gap-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      {children}
    </div>
  );
}

/** Today's plan while a saved plan is fetched: meals on the left, the day card on the right (laptops). */
export function PlanSkeleton({ label = "Loading your plan" }: { label?: string }) {
  const meal = (
    <div className="flex flex-col gap-5 rounded-card border border-line bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-full" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-4 w-36" />
          </div>
        </div>
        <Skeleton className="h-6 w-16" />
      </div>
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
    </div>
  );
  return (
    <div className="w-full">
      <Status label={label} />
      <div aria-hidden className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] lg:items-start lg:gap-10">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2 rounded-card bg-agent-tint/60 p-5">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
          <div className="flex flex-col gap-4">
            {meal}
            {meal}
          </div>
        </div>
        <div className="flex flex-col gap-7 rounded-card border border-line bg-surface p-5">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-full rounded-full" />
          </div>
          <Skeleton className="h-8 w-full" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        </div>
      </div>
    </div>
  );
}
