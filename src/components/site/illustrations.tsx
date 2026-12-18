import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";

/*
  Our own flat illustrations in the Signal palette. Decorative (aria-hidden):
  the text beside each one says the same thing in words.
*/

const C = {
  ink: "#0f1b33",
  primary: "#1f4fd8",
  tint: "#e8eefd",
  line: "#d3dae8",
  agent: "#5b3fc4",
  ok: "#1f8a4c",
  warn: "#b45309",
  danger: "#c4302b",
  staple: "#c7962e",
  protein: "#b9553a",
  legume: "#7b5fb8",
  vegetable: "#2f8253",
  fruit: "#d0587e",
};

/** A street kitchen stall: striped canopy, pots with rising steam, a menu board and a price tag. */
export function StallIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 250" aria-hidden className={cx("h-auto w-full", className)}>
      <ellipse cx="160" cy="232" rx="140" ry="10" fill={C.tint} />
      {/* posts */}
      <rect x="44" y="70" width="8" height="160" rx="3" fill={C.ink} />
      <rect x="268" y="70" width="8" height="160" rx="3" fill={C.ink} />
      {/* canopy */}
      <path d="M26 70 L160 34 L294 70 Z" fill={C.primary} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} d={`M${26 + i * 44.7} 70 q22.35 22 44.7 0`} fill={i % 2 ? "#fff" : C.primary} stroke={C.primary} strokeWidth="2" />
      ))}
      {/* menu board */}
      <g className="np-float">
        <rect x="186" y="96" width="74" height="58" rx="8" fill="#fff" stroke={C.line} strokeWidth="2" />
        <rect x="196" y="107" width="34" height="5" rx="2.5" fill={C.ink} />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect x="196" y={120 + i * 10} width="30" height="4" rx="2" fill={C.line} />
            <rect x="234" y={120 + i * 10} width="16" height="4" rx="2" fill={C.primary} opacity=".55" />
          </g>
        ))}
      </g>
      {/* pots */}
      <g>
        <rect x="70" y="128" width="54" height="34" rx="8" fill={C.ink} />
        <rect x="64" y="124" width="66" height="8" rx="4" fill="#26324d" />
        <rect x="130" y="134" width="44" height="28" rx="8" fill="#26324d" />
        <rect x="125" y="130" width="54" height="7" rx="3.5" fill={C.ink} />
        {[84, 98, 112].map((x, i) => (
          <path key={x} className="np-steam" style={{ animationDelay: `${i * 0.9}s` }} d={`M${x} 118 q-6 -8 0 -16 q6 -8 0 -16`} fill="none" stroke="#9aa8c4" strokeWidth="3" strokeLinecap="round" opacity=".5" />
        ))}
        {[146, 160].map((x, i) => (
          <path key={x} className="np-steam" style={{ animationDelay: `${0.4 + i * 1.1}s` }} d={`M${x} 124 q-5 -7 0 -14 q5 -7 0 -14`} fill="none" stroke="#9aa8c4" strokeWidth="3" strokeLinecap="round" opacity=".5" />
        ))}
      </g>
      {/* counter */}
      <rect x="36" y="160" width="248" height="16" rx="6" fill="#26324d" />
      <rect x="48" y="176" width="224" height="54" rx="6" fill={C.tint} />
      <rect x="64" y="190" width="56" height="26" rx="5" fill="#fff" />
      <rect x="132" y="190" width="56" height="26" rx="5" fill="#fff" />
      <rect x="200" y="190" width="56" height="26" rx="5" fill="#fff" />
      <circle cx="92" cy="203" r="8" fill={C.staple} />
      <circle cx="160" cy="203" r="8" fill={C.vegetable} />
      <circle cx="228" cy="203" r="8" fill={C.fruit} />
      {/* price tag */}
      <g className="np-pop">
        <path d="M206 150 h54 a6 6 0 0 1 6 6 v14 a6 6 0 0 1 -6 6 h-54 l-10 -13 z" fill={C.ok} />
        <circle cx="206" cy="163" r="2.5" fill="#fff" />
        <text x="236" y="167.5" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">
          ₦1,000
        </text>
      </g>
    </svg>
  );
}

/** A phone showing today's plan, drawn with the app's own pieces. */
export function PhonePlanIllustration({ className }: { className?: string }) {
  const meals = [
    { slot: "Breakfast", food: "Pap and akara", price: "₦700", groups: [C.staple, C.legume] },
    { slot: "Lunch", food: "Jollof rice and stewed beans", price: "₦1,700", groups: [C.staple, C.legume] },
    { slot: "Dinner", food: "Eba with egusi soup", price: "₦1,300", groups: [C.staple, C.vegetable] },
  ];
  return (
    <div aria-hidden className={cx("np-float mx-auto w-[260px] max-w-full rounded-[40px] bg-ink p-2.5 shadow-[0_30px_60px_-30px_rgba(15,27,51,.6)]", className)}>
      <div className="flex flex-col gap-3 overflow-hidden rounded-[31px] bg-canvas px-4 pt-6 pb-5">
        <div className="mx-auto h-1.5 w-14 rounded-full bg-ink/15" />
        <p className="text-[11px] text-muted">Friday</p>
        <p className="-mt-2 font-display text-lg font-semibold">Today&apos;s plan</p>
        <div className="rounded-2xl border border-agent-line bg-agent-tint p-3">
          <p className="flex items-center gap-1 text-[10px] font-semibold text-agent">
            <Icon name="spark" size={11} />
            Meal agent
          </p>
          <p className="mt-1 text-[11px] leading-snug text-ink/80">Three meals within your budget, all from vendors near Tanke.</p>
        </div>
        {meals.map((m) => (
          <div key={m.slot} className="flex flex-col gap-1.5 rounded-2xl border border-line bg-surface p-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-muted">{m.slot}</span>
              <span className="text-[11px] font-semibold tabular-nums">{m.price}</span>
            </div>
            <span className="text-[12px] leading-tight font-medium">{m.food}</span>
            <span className="flex gap-1">
              {m.groups.map((g, i) => (
                <span key={i} className="h-1.5 w-5 rounded-full" style={{ background: g }} />
              ))}
            </span>
          </div>
        ))}
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-[10px] text-muted">
            <span>Budget</span>
            <span className="tabular-nums">₦3,700 of ₦4,000</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-line">
            <div className="h-full w-[92%] rounded-full bg-primary" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** A sold-out dish turning into a swapped meal (real sample vendors and prices). */
export function SwapIllustration({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cx("mx-auto flex w-full max-w-sm flex-col items-stretch gap-3", className)}>
      <div className="relative flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-medium text-muted">Lunch · Mama Tola&apos;s Kitchen, Tanke</span>
          <span className="font-medium text-muted line-through">Jollof rice</span>
        </div>
        <span className="np-pop rounded-full bg-danger-tint px-2.5 py-1 text-xs font-semibold text-danger">Sold out</span>
      </div>
      <div className="flex justify-center text-agent">
        <span className="np-float grid size-9 place-items-center rounded-full bg-agent-tint">
          <Icon name="refresh" size={18} />
        </span>
      </div>
      <div className="flex flex-col gap-2 rounded-2xl border border-agent-line bg-surface p-4 shadow-[0_18px_40px_-28px_rgba(91,63,196,.6)]">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] font-medium text-muted">Lunch · Iya Basira Amala Spot, Fate</span>
          <span className="text-sm font-semibold tabular-nums">₦1,200</span>
        </div>
        <span className="font-medium">Amala with ewedu and gbegiri</span>
        <span className="inline-flex items-center gap-1 self-start rounded-full bg-agent-tint px-2 py-0.5 text-[11px] font-medium text-agent">
          <Icon name="spark" size={12} />
          Changed: the jollof sold out
        </span>
      </div>
    </div>
  );
}
