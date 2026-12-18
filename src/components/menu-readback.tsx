"use client";

import { useState } from "react";
import type { IntakeItem } from "@/lib/contract";
import { FoodGroupTags } from "@/components/food-groups";
import { Icon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Price } from "@/components/ui/price";

// Shared by vendor intake and "Add dishes": the agent's menu read-back, which the vendor can fix line by line.

export type EditableItem = IntakeItem & { removed: boolean };

export function toIntakeItem(item: EditableItem): IntakeItem {
  const copy: Partial<EditableItem> = { ...item };
  delete copy.removed;
  return copy as IntakeItem;
}

export function errorText(err: unknown) {
  return err instanceof Error ? err.message : "That didn't go through. Check your connection and try again.";
}

export function ErrorLine({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-control bg-danger-tint px-4 py-3 text-sm font-medium text-danger">
      <Icon name="alert" size={18} className="mt-px" />
      {text}
    </p>
  );
}

export function Reading() {
  return (
    <div role="status" className="flex flex-col items-center gap-5 rounded-card border border-agent-line bg-agent-tint px-6 py-10 text-center">
      <span className="flex gap-2" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-2.5 animate-pulse rounded-full bg-agent motion-reduce:animate-none" style={{ animationDelay: `${i * 200}ms` }} />
        ))}
      </span>
      <div className="flex flex-col gap-2">
        <p className="font-display text-xl font-medium text-agent">Reading your menu…</p>
        <p className="text-[15px] text-ink/75">This takes a few seconds.</p>
      </div>
    </div>
  );
}

/** A read-back line the vendor can fix or remove. */
export function ItemRow({
  item,
  onChange,
  onRemove,
  onRestore,
}: {
  item: EditableItem;
  onChange: (patch: { displayName: string; priceNgn: number }) => void;
  onRemove: () => void;
  onRestore: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(item.displayName);
  const [price, setPrice] = useState(String(item.priceNgn));
  const priceNum = Number(price.replace(/[^\d]/g, ""));
  const valid = name.trim().length > 0 && priceNum > 0 && priceNum <= 1_000_000;

  if (item.removed) {
    return (
      <li className="flex items-center justify-between gap-3 p-5">
        <span className="text-muted line-through">{item.displayName}</span>
        <Button variant="ghost" onClick={onRestore}>
          Undo
        </Button>
      </li>
    );
  }

  if (editing) {
    return (
      <li className="flex flex-col gap-4 bg-primary-tint/40 p-5">
        <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
        <TextField
          label="Price"
          prefix="₦"
          inputMode="numeric"
          value={price}
          onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))}
          error={price && !valid && name.trim() ? "Enter a price in naira." : undefined}
        />
        <div className="flex gap-3">
          <Button
            icon="check"
            disabled={!valid}
            onClick={() => {
              onChange({ displayName: name.trim(), priceNgn: priceNum });
              setEditing(false);
            }}
          >
            Done
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setName(item.displayName);
              setPrice(String(item.priceNgn));
              setEditing(false);
            }}
          >
            Cancel
          </Button>
        </div>
      </li>
    );
  }

  return (
    <li className="flex flex-col gap-3 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-lg leading-tight font-medium">{item.displayName}</p>
          {item.portion && <p className="text-sm text-muted">{item.portion}</p>}
        </div>
        <Price amount={item.priceNgn} className="text-lg" />
      </div>
      <FoodGroupTags groups={item.groups} />
      {item.dishId === null && (
        <Badge tone="agent" icon="spark" className="self-start">
          Tagged by the agent
        </Badge>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-sm font-medium text-primary hover:bg-primary-tint"
        >
          <Icon name="pencil" size={16} />
          Change<span className="sr-only"> {item.displayName}</span>
        </button>
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-sm font-medium text-danger hover:bg-danger-tint"
        >
          <Icon name="x" size={16} />
          Remove<span className="sr-only"> {item.displayName}</span>
        </button>
      </div>
    </li>
  );
}

