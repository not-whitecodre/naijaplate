"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons";

/*
  A modal on laptops, a full-height sheet on phones. Unlike Dialog it stays
  mounted while closed (just hidden), so whatever is inside keeps its state:
  the conversation, and a question still on its way.
*/
export function AskSheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const el = panel.current;
    const focusables = () =>
      Array.from(el?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? []).filter(
        (n) => n.offsetParent !== null,
      );
    // The question box, so people can type at once.
    (el?.querySelector<HTMLElement>("input:not([disabled])") ?? focusables()[0] ?? el)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const f = focusables();
      if (f.length === 0) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, [open, onClose]);

  if (!mounted) return null;
  return createPortal(
    <div className={open ? "fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" : "hidden"}>
      <div aria-hidden className="np-fade absolute inset-0 bg-ink/45 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ask-sheet-title"
        tabIndex={-1}
        className="np-sheet relative flex h-[100svh] w-full flex-col overflow-hidden bg-surface shadow-2xl sm:h-[min(680px,88svh)] sm:max-w-lg sm:rounded-[24px]"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:pt-3">
          <h2 id="ask-sheet-title" className="flex items-center gap-2 text-lg font-semibold">
            <span className="grid size-7 place-items-center rounded-full bg-agent text-white">
              <Icon name="spark" size={15} />
            </span>
            {title}
          </h2>
          <button type="button" onClick={onClose} className="-mr-2 grid size-11 place-items-center rounded-full text-muted hover:bg-canvas hover:text-ink">
            <Icon name="x" />
            <span className="sr-only">Close</span>
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
