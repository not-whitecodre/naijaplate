/* eslint-disable @next/next/no-img-element -- vendor photos come from our storage at any size; a plain lazy img keeps next.config untouched */
import { cx } from "@/components/cx";

/*
  Photos when a vendor has uploaded one, otherwise our own illustrated
  placeholder for the kind of stall. Fixed aspect ratios: no layout shift.
*/

const SCENES: Record<string, { bg: string; art: React.ReactNode }> = {
  canteen: {
    bg: "#f6ead3",
    art: (
      <g>
        <ellipse cx="160" cy="150" rx="70" ry="10" fill="#e9d6b0" />
        <rect x="112" y="92" width="96" height="56" rx="14" fill="#0f1b33" />
        <rect x="102" y="86" width="116" height="12" rx="6" fill="#26324d" />
        <rect x="96" y="104" width="16" height="8" rx="4" fill="#26324d" />
        <rect x="208" y="104" width="16" height="8" rx="4" fill="#26324d" />
        {[136, 160, 184].map((x, i) => (
          <path key={x} className="np-steam" style={{ animationDelay: `${i * 0.8}s` }} d={`M${x} 78 q-7 -9 0 -18 q7 -9 0 -18`} fill="none" stroke="#b8a27a" strokeWidth="4" strokeLinecap="round" opacity=".6" />
        ))}
      </g>
    ),
  },
  "street kitchen": {
    bg: "#e3ebfd",
    art: (
      <g>
        <path d="M80 80 L160 52 L240 80 Z" fill="#1f4fd8" />
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M${80 + i * 40} 80 q20 16 40 0`} fill={i % 2 ? "#fff" : "#1f4fd8"} stroke="#1f4fd8" strokeWidth="2" />
        ))}
        <rect x="90" y="80" width="6" height="74" fill="#0f1b33" />
        <rect x="224" y="80" width="6" height="74" fill="#0f1b33" />
        <rect x="84" y="118" width="152" height="12" rx="5" fill="#26324d" />
        <rect x="96" y="130" width="128" height="26" rx="4" fill="#c9d6fb" />
        <circle cx="130" cy="108" r="9" fill="#c7962e" />
        <circle cx="160" cy="108" r="9" fill="#2f8253" />
        <circle cx="190" cy="108" r="9" fill="#b9553a" />
      </g>
    ),
  },
  "grill stand": {
    bg: "#fbe3d6",
    art: (
      <g>
        <rect x="92" y="112" width="136" height="12" rx="6" fill="#0f1b33" />
        <rect x="112" y="124" width="8" height="32" fill="#0f1b33" />
        <rect x="200" y="124" width="8" height="32" fill="#0f1b33" />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect x={108 + i * 38} y="66" width="4" height="50" rx="2" fill="#8a6a4a" transform={`rotate(-12 ${110 + i * 38} 90)`} />
            {[0, 1, 2].map((j) => (
              <rect key={j} x={102 + i * 38} y={70 + j * 12} width="16" height="9" rx="3" fill="#b9553a" transform={`rotate(-12 ${110 + i * 38} 90)`} />
            ))}
          </g>
        ))}
        <path className="np-pop" d="M150 112 q-8 -14 4 -22 q-2 10 8 12 q6 -10 2 -18 q16 10 8 28 z" fill="#e0702b" />
      </g>
    ),
  },
  "fruit stall": {
    bg: "#e2f1e7",
    art: (
      <g>
        <path d="M96 120 h128 l-12 34 h-104 z" fill="#8a6a4a" />
        <circle cx="128" cy="108" r="18" fill="#e0702b" />
        <circle cx="160" cy="100" r="20" fill="#2f8253" />
        <circle cx="192" cy="110" r="17" fill="#d0587e" />
        <ellipse cx="146" cy="120" rx="22" ry="9" fill="#e0b326" transform="rotate(-18 146 120)" />
        <path d="M160 80 q4 -10 14 -10" stroke="#2f8253" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
    ),
  },
  other: {
    bg: "#ece7fb",
    art: (
      <g>
        <ellipse cx="160" cy="112" rx="62" ry="40" fill="#fff" />
        <ellipse cx="160" cy="112" rx="44" ry="27" fill="#f3f0fb" />
        <circle cx="146" cy="106" r="12" fill="#c7962e" />
        <circle cx="172" cy="104" r="10" fill="#2f8253" />
        <circle cx="162" cy="122" r="9" fill="#b9553a" />
      </g>
    ),
  },
};

function Scene({ type }: { type: string }) {
  const s = SCENES[type] ?? SCENES.other;
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden className="absolute inset-0 h-full w-full">
      <rect width="320" height="200" fill={s.bg} />
      <g opacity=".35">
        {Array.from({ length: 48 }, (_, i) => (
          <circle key={i} cx={12 + (i % 12) * 27} cy={14 + Math.floor(i / 12) * 54} r="1.6" fill="#0f1b33" opacity=".25" />
        ))}
      </g>
      {s.art}
    </svg>
  );
}

/** A shop's cover: the vendor's photo, or the illustrated placeholder. */
export function VendorCover({ url, type, name, className }: { url?: string | null; type: string; name: string; className?: string }) {
  return (
    <div className={cx("relative overflow-hidden bg-canvas", className)}>
      {url ? <img src={url} alt={`${name}`} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" /> : <Scene type={type} />}
    </div>
  );
}

/** A dish photo, or a small placeholder in the dish's first food-group colour. */
export function DishPhoto({ url, name, className }: { url?: string | null; name: string; className?: string }) {
  if (url) {
    return (
      <div className={cx("relative overflow-hidden rounded-control bg-canvas", className)}>
        <img src={url} alt={name} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      </div>
    );
  }
  return (
    <div aria-hidden className={cx("relative grid place-items-center overflow-hidden rounded-control bg-canvas text-muted/60", className)}>
      <svg viewBox="0 0 24 24" className="size-1/2" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="12" cy="12" r="4.5" />
      </svg>
    </div>
  );
}
