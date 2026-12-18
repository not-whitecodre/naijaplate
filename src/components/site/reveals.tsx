"use client";

import { useEffect } from "react";

/*
  Scroll reveals for the public pages. Content is visible by default
  (works without JavaScript). On load, only elements below the fold get
  the hidden state; each reveals once as it enters, then is forgotten,
  so scrolling back up never replays it.
  - [data-reveal]: the element fades and rises.
  - [data-stagger]: its children do, 70 ms apart.
  Off under reduced motion. A 1.5 s safety check reveals anything that
  is already on screen or above it but still hidden.
*/
export function Reveals() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;

    const items: { el: Element; delay: number }[] = [];
    document.querySelectorAll("[data-reveal]").forEach((el) => items.push({ el, delay: 0 }));
    document.querySelectorAll("[data-stagger]").forEach((group) =>
      Array.from(group.children).forEach((el, i) => items.push({ el, delay: Math.min(i, 8) * 70 })),
    );

    const fold = window.innerHeight * 0.92;
    const pending = new Map<Element, number>();
    for (const { el, delay } of items) {
      if (el.getBoundingClientRect().top < fold) continue; // already on screen: leave it alone
      el.classList.add("np-hide");
      pending.set(el, delay);
    }
    if (pending.size === 0) return;

    const show = (el: Element) => {
      const delay = pending.get(el) ?? 0;
      pending.delete(el);
      const h = el as HTMLElement | SVGElement;
      h.style.transitionDelay = delay ? `${delay}ms` : "";
      h.classList.add("np-show");
      requestAnimationFrame(() => h.classList.remove("np-hide"));
      const clean = () => {
        h.classList.remove("np-show");
        h.style.transitionDelay = "";
      };
      setTimeout(clean, delay + 800);
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          io.unobserve(e.target);
          show(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    pending.forEach((_, el) => io.observe(el));

    // Safety net: nothing on screen (or skipped past, as with an anchor jump) stays hidden.
    const check = () =>
      pending.forEach((_, el) => {
        if (el.getBoundingClientRect().top < window.innerHeight) {
          io.unobserve(el);
          show(el);
        }
      });
    const safety = setTimeout(check, 1500);
    window.addEventListener("hashchange", check);

    return () => {
      clearTimeout(safety);
      window.removeEventListener("hashchange", check);
      io.disconnect();
      pending.forEach((_, el) => el.classList.remove("np-hide"));
    };
  }, []);
  return null;
}
