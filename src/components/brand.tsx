import Link from "next/link";
import type { Role } from "@/lib/contract";
import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";

/*
  The mark: a cobalt tile with three signal dots rising, one per meal.
  Not food imagery, on purpose: NaijaPlate reads as a network tool.
*/
export function BrandMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden className={cx("shrink-0", className)}>
      <rect width="32" height="32" rx="9" fill="#1F4FD8" />
      <circle cx="9.5" cy="21" r="2.6" fill="#fff" opacity=".55" />
      <circle cx="16" cy="16" r="2.6" fill="#fff" opacity=".8" />
      <circle cx="22.5" cy="11" r="2.6" fill="#fff" />
      <path d="M9.5 21L16 16l6.5-5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".55" fill="none" />
    </svg>
  );
}

export function Wordmark({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <span className={cx("inline-flex items-center gap-2", className)}>
      <BrandMark />
      {/* compact: below 360px only the mark shows, to leave room in the header */}
      <span className={cx("font-display text-lg font-bold tracking-tight", compact && "hidden min-[360px]:inline")}>
        Naija<span className="text-primary">Plate</span>
      </span>
    </span>
  );
}

/** Top bar for signed-in screens. Shows which side you are on. */
export function AppHeader({ role, right, width = "max-w-xl" }: { role?: Role; right?: React.ReactNode; width?: string }) {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-canvas/90 backdrop-blur supports-[backdrop-filter]:bg-canvas/75">
      <div className={cx("mx-auto flex h-16 w-full items-center justify-between gap-3 px-5", width)}>
        <Link href="/" className="inline-flex min-h-11 items-center shrink-0 rounded-lg" aria-label="NaijaPlate home">
          <Wordmark compact />
        </Link>
        <div className="flex min-w-0 items-center gap-1.5">
          {(role === "eater" || role === "vendor" || role === "supplier") && (
            <span
              className={cx(
                "inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-full sm:px-3",
                role === "vendor" ? "bg-warn-tint text-warn" : role === "supplier" ? "bg-ok-tint text-ok" : "bg-primary-tint text-primary",
              )}
            >
              <Icon name={role === "vendor" ? "store" : role === "supplier" ? "crate" : "plate"} size={18} />
              <span className="sr-only sm:not-sr-only sm:text-sm sm:font-medium">{role === "vendor" ? "Shop" : role === "supplier" ? "Supplies" : "Meals"}</span>
            </span>
          )}
          {right}
        </div>
      </div>
    </header>
  );
}

/** Centred mobile column used by every screen. */
export function Screen({ className, ...rest }: React.ComponentProps<"main">) {
  return (
    <main
      className={cx("mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-5 pt-8 pb-12", className)}
      {...rest}
    />
  );
}
