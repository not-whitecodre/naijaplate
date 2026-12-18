import type { ReactNode } from "react";

/** Label beside an icon: hidden in the rail (still read out), shown as a tooltip on hover or focus. */
export function RailLabel({ children }: { children: ReactNode }) {
  return (
    <>
      <span className="truncate rail:sr-only">{children}</span>
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 hidden -translate-y-1/2 rounded-md bg-ink px-2.5 py-1.5 text-[13px] font-medium whitespace-nowrap text-white shadow-lg rail:group-hover:block rail:group-focus-visible:block"
      >
        {children}
      </span>
    </>
  );
}

