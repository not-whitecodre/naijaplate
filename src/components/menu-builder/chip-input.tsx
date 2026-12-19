"use client";

import { useId, useState } from "react";
import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";

/** Type a word, then Enter or a comma, to add a chip. Backspace on an empty box removes the last one. */
export function ChipInput({
  label,
  hint,
  values,
  onChange,
  max = 20,
  placeholder,
  check,
}: {
  /** Optional rule per chip: returns the cleaned value or a message shown under the box. */
  check?: (raw: string) => { ok: true; value: string } | { ok: false; error: string };
  label: string;
  hint?: string;
  values: string[];
  onChange: (values: string[]) => void;
  max?: number;
  placeholder?: string;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const full = values.length >= max;

  function add(raw: string) {
    const parts = raw
      .split(",")
      .map((p) => p.trim().replace(/\s+/g, " ").slice(0, 40))
      .filter(Boolean);
    if (!parts.length) return;
    const next = [...values];
    let bad: string | null = null;
    const kept: string[] = [];
    for (const raw of parts) {
      const c = check ? check(raw) : ({ ok: true, value: raw } as const);
      if (c.ok) kept.push(c.value);
      else {
        bad = c.error;
        if (kept.length === 0) setText(raw);
      }
    }
    setError(bad);
    if (bad && !kept.length) return;
    for (const p of kept) if (next.length < max && !next.some((v) => v.toLowerCase() === p.toLowerCase())) next.push(p);
    onChange(next);
    setText("");
  }

  return (
    <div className="flex flex-col gap-2.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      <div
        className={cx(
          "flex min-h-12 flex-wrap items-center gap-1.5 rounded-control border bg-surface p-1.5",
          error ? "border-danger" : "border-line-strong focus-within:border-primary",
        )}
      >
        {values.map((v) => (
          <span key={v} className="inline-flex h-9 items-center gap-0.5 rounded-full bg-canvas pr-0.5 pl-3 text-sm">
            {v}
            <button
              type="button"
              onClick={() => onChange(values.filter((x) => x !== v))}
              className="-my-1 grid size-11 place-items-center rounded-full text-muted hover:bg-line hover:text-ink lg:size-8"
            >
              <Icon name="x" size={14} />
              <span className="sr-only">Remove {v}</span>
            </button>
          </span>
        ))}
        <input
          id={id}
          value={text}
          disabled={full}
          aria-describedby={[hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined}
          aria-invalid={error ? true : undefined}
          onChange={(e) => {
            const v = e.target.value;
            if (error) setError(null);
            if (v.includes(",")) add(v);
            else setText(v);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(text);
            } else if (e.key === "Backspace" && !text && values.length) {
              onChange(values.slice(0, -1));
            }
          }}
          onBlur={() => add(text)}
          placeholder={full ? `Up to ${max}` : values.length ? "Add another" : placeholder}
          className={cx("h-9 min-w-[8rem] flex-1 bg-transparent px-2 text-base placeholder:text-muted/70 focus:outline-none")}
        />
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
