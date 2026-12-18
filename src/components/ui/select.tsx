"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";

/*
  Our own select: a button that opens a listbox.
  Keyboard: arrows, Home/End, type-ahead, Enter or Space to pick, Escape or
  Tab to close. Focus stays on the listbox while open (aria-activedescendant).
  On phones it opens as a bottom sheet; on wider screens as a popover.
*/

export type SelectOption = { value: string; label: string };

function useIsPhone() {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const on = () => setPhone(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return phone;
}

export function Select({
  label,
  hideLabel,
  value,
  options,
  onChange,
  disabled,
  size = "md",
  className,
  buttonClassName,
}: {
  label: string;
  /** Keep the label for screen readers only. */
  hideLabel?: boolean;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
  buttonClassName?: string;
}) {
  const id = useId();
  const phone = useIsPhone();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", at: 0 });

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const current = options.find((o) => o.value === value);

  function show() {
    if (disabled) return;
    setActive(selectedIndex);
    setOpen(true);
  }
  function close(refocus = true) {
    setOpen(false);
    if (refocus) button.current?.focus();
  }
  function pick(i: number) {
    const o = options[i];
    if (o) onChange(o.value);
    close();
  }

  useEffect(() => {
    if (!open) return;
    list.current?.focus();
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!box.current?.contains(t) && !list.current?.contains(t)) close(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  useEffect(() => {
    if (open) document.getElementById(`${id}-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, id]);

  function onListKey(e: KeyboardEvent) {
    const last = options.length - 1;
    const move = (i: number) => {
      e.preventDefault();
      setActive(Math.min(last, Math.max(0, i)));
    };
    switch (e.key) {
      case "ArrowDown":
        return move(active + 1);
      case "ArrowUp":
        return move(active - 1);
      case "Home":
        return move(0);
      case "End":
        return move(last);
      case "PageDown":
        return move(active + 8);
      case "PageUp":
        return move(active - 8);
      case "Enter":
      case " ":
        e.preventDefault();
        return pick(active);
      case "Escape":
        e.preventDefault();
        return close();
      case "Tab":
        return close(false);
    }
    if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const now = e.timeStamp;
      const t = typed.current;
      t.text = now - t.at > 700 ? e.key.toLowerCase() : t.text + e.key.toLowerCase();
      t.at = now;
      const from = t.text.length === 1 ? active + 1 : active;
      const order = [...options.slice(from), ...options.slice(0, from)];
      const hit = order.find((o) => o.label.toLowerCase().startsWith(t.text));
      if (hit) setActive(options.indexOf(hit));
    }
  }

  const heights = { sm: "h-11 lg:h-10 text-sm", md: "min-h-12 text-base", lg: "min-h-14 text-lg" };

  const listbox = (
    <ul
      ref={list}
      id={`${id}-list`}
      role="listbox"
      tabIndex={-1}
      aria-labelledby={`${id}-label`}
      aria-activedescendant={`${id}-opt-${active}`}
      onKeyDown={onListKey}
      className={cx(
        "np-scroll overflow-y-auto overscroll-contain p-1.5 focus:outline-none",
        phone ? "max-h-[60svh] pb-[max(0.5rem,env(safe-area-inset-bottom))]" : "max-h-72",
      )}
    >
      {options.map((o, i) => {
        const selected = o.value === value;
        return (
          <li
            key={o.value}
            id={`${id}-opt-${i}`}
            role="option"
            aria-selected={selected}
            onPointerMove={() => setActive(i)}
            onClick={() => pick(i)}
            className={cx(
              "flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 whitespace-nowrap",
              phone ? "min-h-12 text-base" : "min-h-10 text-[15px]",
              i === active ? "bg-primary-tint text-primary" : "text-ink",
              selected && "font-medium",
            )}
          >
            {o.label}
            {selected && <Icon name="check" size={16} className="shrink-0" />}
          </li>
        );
      })}
    </ul>
  );

  return (
    <div ref={box} className={cx("relative flex flex-col gap-2.5", className)}>
      <span id={`${id}-label`} className={hideLabel ? "sr-only" : "text-sm font-medium text-ink"}>
        {label}
      </span>
      <button
        ref={button}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => (open ? close() : show())}
        onKeyDown={(e) => {
          if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
            e.preventDefault();
            show();
          }
        }}
        className={cx(
          "flex w-full items-center justify-between gap-2 rounded-control border border-line-strong bg-surface px-3.5 text-left whitespace-nowrap text-ink transition-colors hover:border-primary disabled:cursor-not-allowed disabled:opacity-60",
          open && "border-primary",
          heights[size],
          buttonClassName,
        )}
      >
        <span id={`${id}-value`} className="truncate tabular-nums">
          {current?.label ?? "Choose"}
        </span>
        <Icon name="chevron-right" size={16} className={cx("shrink-0 rotate-90 text-muted transition-transform", open && "-rotate-90")} />
      </button>

      {open &&
        !phone && (
          <div className="absolute top-full right-0 left-0 z-40 mt-1.5 min-w-full rounded-card border border-line bg-surface shadow-[0_18px_40px_-20px_rgba(15,27,51,.45)] sm:min-w-[12rem]">
            {listbox}
          </div>
        )}

      {open &&
        phone &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-end">
            <div aria-hidden className="absolute inset-0 bg-ink/40" onClick={() => close()} />
            <div className="relative w-full rounded-t-[24px] bg-surface shadow-2xl">
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-2">
                <p className="font-semibold">{label}</p>
                <button type="button" onClick={() => close()} className="grid size-11 place-items-center rounded-full text-muted">
                  <Icon name="x" />
                  <span className="sr-only">Close</span>
                </button>
              </div>
              {listbox}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

/** Times every half hour, for opening hours. Values are "HH:MM" (24 h). */
const TIMES: SelectOption[] = Array.from({ length: 48 }, (_, i) => {
  const h = Math.floor(i / 2);
  const m = i % 2 ? "30" : "00";
  const value = `${String(h).padStart(2, "0")}:${m}`;
  const label = `${h % 12 || 12}:${m} ${h < 12 ? "am" : "pm"}`;
  return { value, label };
});

export function TimeSelect({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const v = (value ?? "").slice(0, 5);
  const options = v && !TIMES.some((t) => t.value === v) ? [...TIMES, { value: v, label: v }].sort((a, b) => a.value.localeCompare(b.value)) : TIMES;
  return <Select label={label} value={v} options={options} onChange={onChange} disabled={disabled} size="lg" />;
}
