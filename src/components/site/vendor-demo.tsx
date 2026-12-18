"use client";

import { useState } from "react";
import type { FoodGroup } from "@/lib/contract";
import { AvailabilitySwitch } from "@/components/availability-switch";
import { FoodGroupTags } from "@/components/food-groups";
import { Icon } from "@/components/icons";
import { formatNaira } from "@/components/ui/price";

/*
  A fixed example of the vendor agent's read-back: no model call. The
  real screen reads the vendor's own words.
*/
const EXAMPLES = {
  english: {
    label: "English",
    text: "jollof rice 1000, beans 700, dodo 400, moi moi 500",
    items: [
      { name: "Jollof rice", price: 1000, groups: ["staple"] },
      { name: "Beans", price: 700, groups: ["legume"] },
      { name: "Dodo (fried plantain)", price: 400, groups: ["staple"] },
      { name: "Moi moi", price: 500, groups: ["legume"] },
    ],
  },
  pidgin: {
    label: "Pidgin",
    text: "amala na 300, ewedu 200, gbegiri 200, assorted meat 800",
    items: [
      { name: "Amala", price: 300, groups: ["staple"] },
      { name: "Ewedu", price: 200, groups: ["vegetable"] },
      { name: "Gbegiri", price: 200, groups: ["legume"] },
      { name: "Assorted meat", price: 800, groups: ["animal_protein"] },
    ],
  },
} satisfies Record<string, { label: string; text: string; items: { name: string; price: number; groups: FoodGroup[] }[] }>;

export function ReadBackDemo() {
  const [lang, setLang] = useState<keyof typeof EXAMPLES>("english");
  const ex = EXAMPLES[lang];
  return (
    <div className="flex flex-col gap-5 rounded-[28px] bg-surface p-5 ring-1 ring-line sm:p-7">
      <div role="group" aria-label="Example language" className="flex gap-2">
        {(Object.keys(EXAMPLES) as (keyof typeof EXAMPLES)[]).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={lang === k}
            onClick={() => setLang(k)}
            className="inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium aria-pressed:border-primary aria-pressed:bg-primary-tint aria-pressed:text-primary border-line"
          >
            {EXAMPLES[k].label}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-muted">The vendor types</p>
        <p className="rounded-control border border-line-strong bg-canvas px-4 py-3 font-mono text-[15px]">{ex.text}</p>
      </div>
      <div className="flex flex-col gap-2">
        <p className="flex items-center gap-1.5 text-sm font-medium text-agent">
          <Icon name="spark" size={16} />
          The agent reads it back
        </p>
        <ul className="flex flex-col divide-y divide-line rounded-card border border-line">
          {ex.items.map((i) => (
            <li key={i.name} className="flex flex-col gap-2 px-4 py-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium">{i.name}</span>
                <span className="font-medium tabular-nums">{formatNaira(i.price)}</span>
              </div>
              <FoodGroupTags groups={i.groups as FoodGroup[]} />
            </li>
          ))}
        </ul>
      </div>
      <p className="flex items-center gap-2 text-sm text-muted">
        <Icon name="info" size={16} />
        An example. Nothing is saved until the vendor taps Yes.
      </p>
    </div>
  );
}

export function SoldOutDemo() {
  const [on, setOn] = useState(true);
  return (
    <div className="flex flex-col gap-4 rounded-[28px] bg-surface p-5 ring-1 ring-line sm:p-7">
      <div className="flex items-center justify-between gap-4 rounded-card border border-line p-4">
        <div>
          <p className="font-medium">Jollof rice</p>
          <p className="text-sm text-muted">₦1,000 · 1 plate</p>
        </div>
        <AvailabilitySwitch name="Jollof rice (example)" on={on} onToggle={() => setOn(!on)} />
      </div>
      <p aria-live="polite" className={on ? "text-[15px] text-muted" : "text-[15px] font-medium text-ok"}>
        {on ? "Try it: tap the switch." : "Sold out for today. Plans that used it get that meal re-planned, and it comes back on tomorrow."}
      </p>
    </div>
  );
}
