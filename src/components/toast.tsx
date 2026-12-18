"use client";

import { useEffect, useSyncExternalStore } from "react";
import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";

/*
  Small confirmation toasts. Call toast("Saved") or toast.error("…") from
  anywhere on the client; <Toaster /> sits once in the root layout.
  Phones: bottom centre above the tab bar. Laptops: bottom right.
  Up to 3 at once, gone after 4 s, closable. Success is a polite status,
  errors are alerts. Forms keep their inline errors too.
*/

type Tone = "success" | "error" | "info";
type Toast = { id: number; tone: Tone; text: string };

let toasts: Toast[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function push(text: string, tone: Tone) {
  toasts = [...toasts, { id: ++seq, tone, text }].slice(-3);
  emit();
}
function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

export const toast = Object.assign((text: string) => push(text, "success"), {
  error: (text: string) => push(text, "error"),
  info: (text: string) => push(text, "info"),
});

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const EMPTY: Toast[] = [];

function Item({ t }: { t: Toast }) {
  useEffect(() => {
    const timer = setTimeout(() => dismiss(t.id), 4000);
    return () => clearTimeout(timer);
  }, [t.id]);
  const error = t.tone === "error";
  return (
    <li
      role={error ? "alert" : "status"}
      className="pointer-events-auto flex w-full items-start gap-3 rounded-control bg-ink py-2 pr-1 pl-4 text-[15px] text-white shadow-[0_18px_40px_-16px_rgba(15,27,51,.6)] motion-safe:animate-[np-rise-in_.22s_ease-out]"
    >
      <Icon name={error ? "alert" : t.tone === "info" ? "info" : "check"} size={18} className={cx("mt-2.5 shrink-0", error ? "text-[#ff9b8f]" : "text-[#7fd9a8]")} />
      <p className="min-w-0 flex-1 py-2 leading-snug">{t.text}</p>
      <button type="button" onClick={() => dismiss(t.id)} className="grid size-10 shrink-0 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white">
        <Icon name="x" size={16} />
        <span className="sr-only">Dismiss</span>
      </button>
    </li>
  );
}

export function Toaster() {
  const list = useSyncExternalStore(subscribe, () => toasts, () => EMPTY);
  return (
    <ol
      aria-label="Notifications"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--tabbar)+0.75rem)] z-[60] mx-auto flex w-[min(100%-1.5rem,26rem)] flex-col gap-2 lg:inset-x-auto lg:right-6 lg:bottom-6 lg:mx-0"
    >
      {list.map((t) => (
        <Item key={t.id} t={t} />
      ))}
    </ol>
  );
}
