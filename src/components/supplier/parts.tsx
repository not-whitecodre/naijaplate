"use client";

import type { EnquiryStatus } from "@/lib/contract";
import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";
import { formatNaira } from "@/components/ui/price";

export const UNIT_CHIPS = ["Bag", "50 kg bag", "Bucket", "Basket", "Carton", "Litre"];
export const PRICE_MIN = 1;
export const PRICE_MAX = 10_000_000;
export const NAME_MAX = 60;
export const UNIT_MAX = 30;
export const DESC_MAX = 140;
export const NOTE_MIN = 2;
export const NOTE_MAX = 140;

export const priceOf = (t: string) => Number(t.replace(/[^\d]/g, "")) || 0;
export const priceText = (n: number) => (n ? n.toLocaleString("en-NG") : "");

/** One plain sentence for what's wrong with an item, or null. */
export function itemProblem(i: { name: string; unit: string; price: string }): string | null {
  if (!i.name.trim()) return "Add the item's name.";
  if (!i.unit.trim()) return "Add the unit, for example Bag.";
  const p = priceOf(i.price);
  if (p < PRICE_MIN) return "Add a price in naira.";
  if (p > PRICE_MAX) return `Keep the price under ${formatNaira(PRICE_MAX)}.`;
  return null;
}

/** Name, unit (with quick chips) and price for one item. */
export function ItemFields({
  value,
  onChange,
  showErrors,
  idPrefix,
}: {
  value: { name: string; unit: string; price: string };
  onChange: (v: { name: string; unit: string; price: string }) => void;
  showErrors?: boolean;
  idPrefix: string;
}) {
  const field =
    "h-12 w-full min-w-0 rounded-control border bg-surface px-3.5 text-base placeholder:text-muted/70 focus:border-primary focus:outline-none";
  const bad = (empty: boolean) => (showErrors && empty ? "border-danger" : "border-line-strong");
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">Item</span>
        <input
          id={`${idPrefix}-name`}
          value={value.name}
          onChange={(e) => onChange({ ...value, name: e.target.value })}
          maxLength={NAME_MAX}
          placeholder="Local rice"
          autoComplete="off"
          className={cx(field, bad(!value.name.trim()))}
        />
      </label>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,9rem)] gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Unit</span>
          <input
            value={value.unit}
            onChange={(e) => onChange({ ...value, unit: e.target.value })}
            maxLength={UNIT_MAX}
            placeholder="50 kg bag"
            autoComplete="off"
            className={cx(field, bad(!value.unit.trim()))}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Price</span>
          <span className="relative">
            <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">
              ₦
            </span>
            <input
              inputMode="numeric"
              value={value.price}
              onChange={(e) => onChange({ ...value, price: priceText(priceOf(e.target.value)) })}
              placeholder="62,000"
              autoComplete="off"
              className={cx(field, "pl-8 tabular-nums", bad(priceOf(value.price) < PRICE_MIN))}
            />
          </span>
        </label>
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick units">
        {UNIT_CHIPS.map((u) => {
          const on = value.unit.trim().toLowerCase() === u.toLowerCase();
          return (
            <button
              key={u}
              type="button"
              aria-pressed={on}
              onClick={() => onChange({ ...value, unit: u })}
              className={cx(
                "inline-flex h-11 items-center rounded-full border px-3 text-[13px] font-medium whitespace-nowrap transition-colors lg:h-9",
                on ? "border-primary bg-primary-tint text-primary" : "border-line bg-surface text-ink hover:border-primary",
              )}
            >
              {u}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** A compact in-stock switch for a price-list row. */
export function StockSwitch({ name, on, disabled, onToggle }: { name: string; on: boolean; disabled?: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={`${name} in stock`}
      disabled={disabled}
      onClick={onToggle}
      className={cx(
        "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border pr-3 pl-1.5 text-[13px] font-medium whitespace-nowrap transition-colors disabled:opacity-60",
        on ? "border-ok/30 bg-ok-tint text-ok" : "border-line bg-canvas text-muted",
      )}
    >
      <span aria-hidden className="grid size-8 place-items-center rounded-full bg-surface">
        <Icon name={on ? "check" : "x"} size={14} />
      </span>
      {on ? "In stock" : "Out of stock"}
    </button>
  );
}

const STATUS: Record<EnquiryStatus, { text: string; tone: string }> = {
  sent: { text: "Sent", tone: "bg-primary-tint text-primary" },
  seen: { text: "Seen", tone: "bg-canvas text-ink" },
  can_supply: { text: "Can supply", tone: "bg-ok-tint text-ok" },
  cannot_supply: { text: "Can't supply", tone: "bg-canvas text-muted" },
};

export function StatusPill({ status, newLabel }: { status: EnquiryStatus; newLabel?: boolean }) {
  const s = STATUS[status];
  return (
    <span className={cx("inline-flex h-7 shrink-0 items-center rounded-full px-2.5 text-[12px] font-semibold whitespace-nowrap", s.tone)}>
      {newLabel && status === "sent" ? "New" : s.text}
    </span>
  );
}

/** "just now", "5 min ago", "3 h ago", "2 days ago". */
export function timeAgo(iso: string, now = Date.now()) {
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return `${d} ${d === 1 ? "day" : "days"} ago`;
}
