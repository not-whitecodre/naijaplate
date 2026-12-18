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
}: {
  label: string;
  hint?: string;
  values: string[];
  onChange: (values: string[]) => void;
  max?: number;
  placeholder?: string;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const full = values.length >= max;

  function add(raw: string) {
    const parts = raw
      .split(",")
      .map((p) => p.trim().replace(/\s+/g, " ").slice(0, 40))
      .filter(Boolean);
    if (!parts.length) return;
    const next = [...values];
    for (const p of parts) if (next.length < max && !next.some((v) => v.toLowerCase() === p.toLowerCase())) next.push(p);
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
      <div className="flex min-h-12 flex-wrap items-center gap-1.5 rounded-control border border-line-strong bg-surface p-1.5 focus-within:border-primary">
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
          aria-describedby={hint ? `${id}-hint` : undefined}
          onChange={(e) => {
            const v = e.target.value;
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
    </div>
  );
}
