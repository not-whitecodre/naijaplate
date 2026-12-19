"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/*
  Labels in the collapsed sidebar rail. The visible label stays in the link
  as its accessible name (screen-reader only in the rail). The tooltip is
  drawn in a portal with fixed positioning, so the rail's scroll box can't
  clip it or grow a sideways scrollbar.
*/

const railOn = () => typeof document !== "undefined" && document.documentElement.hasAttribute("data-rail");

/** Tooltip for the element this sits inside (its parent), only while the rail is collapsed. */
export function RailTip({ label }: { label: string }) {
  const id = useId();
  const marker = useRef<HTMLSpanElement>(null);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const host = marker.current?.parentElement;
    if (!host) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const place = () => {
      const r = host.getBoundingClientRect();
      setAt({ x: r.right + 10, y: r.top + r.height / 2 });
      host.setAttribute("aria-describedby", id);
    };
    const show = (delay: number) => {
      if (!railOn()) return;
      clearTimeout(timer);
      timer = setTimeout(place, delay);
    };
    const hide = () => {
      clearTimeout(timer);
      setAt(null);
      host.removeAttribute("aria-describedby");
    };
    // Mouse only: a touch tap must go straight through.
    const enter = (e: PointerEvent) => e.pointerType === "mouse" && show(120);
    const focus = () => host.matches(":focus-visible") && show(0);
    const key = (e: KeyboardEvent) => e.key === "Escape" && hide();
    host.addEventListener("pointerenter", enter);
    host.addEventListener("pointerleave", hide);
    host.addEventListener("focus", focus);
    host.addEventListener("blur", hide);
    host.addEventListener("pointerdown", hide);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      hide();
      host.removeEventListener("pointerenter", enter);
      host.removeEventListener("pointerleave", hide);
      host.removeEventListener("focus", focus);
      host.removeEventListener("blur", hide);
      host.removeEventListener("pointerdown", hide);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [id]);

  return (
    <>
      <span ref={marker} hidden />
      {at &&
        createPortal(
          <span
            id={id}
            role="tooltip"
            style={{ left: at.x, top: at.y }}
            className="np-tip pointer-events-none fixed z-[60] -translate-y-1/2 rounded-md bg-ink px-2.5 py-1.5 text-[13px] font-medium whitespace-nowrap text-white shadow-lg"
          >
            <span aria-hidden className="absolute top-1/2 -left-1 size-2 -translate-y-1/2 rotate-45 rounded-[1px] bg-ink" />
            {label}
          </span>,
          document.body,
        )}
    </>
  );
}

/** Label beside an icon: hidden in the rail (still the accessible name), with a tooltip there. */
export function RailLabel({ children }: { children: ReactNode }) {
  return (
    <>
      <span className="truncate rail:sr-only">{children}</span>
      {typeof children === "string" && <RailTip label={children} />}
    </>
  );
}
