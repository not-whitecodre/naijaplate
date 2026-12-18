"use client";

import { useEffect, useRef, useState } from "react";

/*
  Counts up once to an exact, verified value when it first scrolls into
  view. Server HTML and reduced motion show the final value; it only
  starts low if it is below the fold. Width is reserved with the final
  text so nothing shifts.
*/
export function CountUp({
  to,
  from = 0,
  prefix = "",
  suffix = "",
  grouped = false,
  ms = 1100,
}: {
  to: number;
  from?: number;
  prefix?: string;
  suffix?: string;
  /** Show thousands separators (₦1,687). */
  grouped?: boolean;
  ms?: number;
}) {
  const format = (n: number) => `${prefix}${grouped ? n.toLocaleString("en-NG") : n}${suffix}`;
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(to);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;
    setValue(from);
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / ms);
        const eased = 1 - Math.pow(1 - p, 3);
        setValue(p >= 1 ? to : Math.round(from + (to - from) * eased));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    const safety = setTimeout(() => {
      if (el.getBoundingClientRect().top < window.innerHeight) setValue((v) => (v === from ? to : v));
    }, 1500);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(safety);
    };
  }, [to, from, ms]); // format is derived from props that never change

  return (
    <span ref={ref} className="relative inline-grid tabular-nums">
      <span aria-hidden className="invisible col-start-1 row-start-1">
        {format(to)}
      </span>
      <span aria-hidden className="col-start-1 row-start-1">
        {format(value)}
      </span>
      <span className="sr-only">{format(to)}</span>
    </span>
  );
}
