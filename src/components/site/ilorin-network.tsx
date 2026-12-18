"use client";

import { useEffect, useRef, useState } from "react";

/*
  Our own network, drawn from our own sample data: the six Ilorin areas,
  the sample vendors in them, and one eater in Tanke. Plans travel from
  vendors to the eater; then a dish sells out and lunch is re-planned
  from another area. A schematic, not a map.
  Static under reduced motion; pauses off screen.
*/

const AREAS = {
  sango: { x: 192, y: 42, name: "Sango" },
  gra: { x: 176, y: 112, name: "GRA" },
  adewole: { x: 70, y: 120, name: "Adewole" },
  ojaoba: { x: 116, y: 182, name: "Oja-Oba" },
  fate: { x: 288, y: 92, name: "Fate" },
  tanke: { x: 262, y: 190, name: "Tanke" },
} as const;

const ROADS: [keyof typeof AREAS, keyof typeof AREAS][] = [
  ["sango", "gra"],
  ["gra", "adewole"],
  ["gra", "ojaoba"],
  ["gra", "fate"],
  ["fate", "tanke"],
  ["ojaoba", "tanke"],
  ["adewole", "ojaoba"],
  ["gra", "tanke"],
  ["sango", "fate"],
];

const VENDORS = {
  grill: { x: 222, y: 26 },
  fruit: { x: 150, y: 96 },
  amala: { x: 316, y: 74 },
  tuwo: { x: 92, y: 206 },
  tola: { x: 292, y: 160 },
  breakfast: { x: 44, y: 102 },
  pap: { x: 232, y: 214 },
};

const EATER = { x: 320, y: 228 };

type Route = { id: string; from: keyof typeof VENDORS; label: string };
const BASE: Route[] = [
  { id: "r-pap", from: "pap", label: "Breakfast" },
  { id: "r-tola", from: "tola", label: "Lunch" },
  { id: "r-fruit", from: "fruit", label: "Snack" },
];
const SWAP: Route = { id: "r-amala", from: "amala", label: "Lunch" };

const path = (from: { x: number; y: number }) => {
  const mx = (from.x + EATER.x) / 2 + (from.y - EATER.y) * 0.18;
  const my = (from.y + EATER.y) / 2 - (from.x - EATER.x) * 0.18;
  return `M${from.x} ${from.y} Q${mx} ${my} ${EATER.x} ${EATER.y}`;
};

export function IlorinNetwork() {
  const svg = useRef<SVGSVGElement>(null);
  const [soldOut, setSoldOut] = useState(false);

  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
    let timer: ReturnType<typeof setInterval> | undefined;

    const apply = () => {
      const run = visible && !reduce.matches && !document.hidden;
      if (run) {
        el.unpauseAnimations();
        if (!timer) timer = setInterval(() => setSoldOut((s) => !s), 4800);
      } else {
        el.pauseAnimations();
        if (reduce.matches) {
          el.setCurrentTime(1.1);
          setSoldOut(false);
        }
        clearInterval(timer);
        timer = undefined;
      }
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      apply();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", apply);
    reduce.addEventListener("change", apply);
    apply();
    return () => {
      io.disconnect();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", apply);
      reduce.removeEventListener("change", apply);
    };
  }, []);

  const routes = soldOut ? [BASE[0], SWAP, BASE[2]] : BASE;

  return (
    <figure className="flex flex-col gap-3">
      <svg ref={svg} viewBox="0 0 360 260" className="h-auto w-full" role="img" aria-labelledby="net-title net-desc">
        <title id="net-title">How a plan moves through NaijaPlate in Ilorin</title>
        <desc id="net-desc">
          Six Ilorin areas linked together. Sample vendors send breakfast, lunch and a snack to one eater in Tanke. When the lunch dish sells out, lunch is re-planned from a vendor in Fate.
        </desc>

        {ROADS.map(([a, b]) => (
          <line key={a + b} x1={AREAS[a].x} y1={AREAS[a].y} x2={AREAS[b].x} y2={AREAS[b].y} stroke="rgba(160,185,255,.22)" strokeWidth="1" strokeDasharray="2 4" />
        ))}

        {Object.entries(VENDORS).map(([k, v]) => {
          const area = Object.values(AREAS).reduce((best, a) => (Math.hypot(a.x - v.x, a.y - v.y) < Math.hypot(best.x - v.x, best.y - v.y) ? a : best));
          return <line key={`va-${k}`} x1={v.x} y1={v.y} x2={area.x} y2={area.y} stroke="rgba(160,185,255,.18)" strokeWidth="1" />;
        })}

        {[...BASE, SWAP].map((r) => {
          const active = routes.some((x) => x.id === r.id);
          return (
            <path
              key={r.id}
              id={r.id}
              d={path(VENDORS[r.from])}
              fill="none"
              stroke={r.id === "r-amala" ? "#b9a6ff" : "#7d9dff"}
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity={active ? 0.9 : 0.08}
              style={{ transition: "opacity .6s" }}
            />
          );
        })}

        {routes.map((r, i) => (
          <circle key={`p-${r.id}`} r="3.2" fill={r.id === "r-amala" ? "#d6ccff" : "#fff"}>
            <animateMotion dur="2.4s" begin={`${i * 0.5}s`} repeatCount="indefinite" rotate="auto">
              <mpath href={`#${r.id}`} />
            </animateMotion>
          </circle>
        ))}

        {Object.entries(AREAS).map(([k, a]) => (
          <g key={k}>
            <circle cx={a.x} cy={a.y} r="7" fill="#0f1b33" stroke="rgba(160,185,255,.55)" strokeWidth="1.2" />
            <circle cx={a.x} cy={a.y} r="2.4" fill="rgba(190,205,255,.9)" />
            <text x={a.x} y={a.y - 13} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="rgba(225,232,255,.92)">
              {a.name}
            </text>
          </g>
        ))}

        {Object.entries(VENDORS).map(([k, v]) => {
          const out = soldOut && k === "tola";
          return (
            <g key={k}>
              <rect x={v.x - 6} y={v.y - 6} width="12" height="12" rx="3.5" fill={out ? "#e5484d" : k === "amala" && soldOut ? "#8b6cf0" : "#1f4fd8"} stroke="rgba(255,255,255,.7)" strokeWidth="1" style={{ transition: "fill .4s" }} />
              {out && (
                <g>
                  <rect x={v.x - 26} y={v.y - 27} width="52" height="15" rx="7.5" fill="#e5484d" />
                  <text x={v.x} y={v.y - 16.5} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#fff">
                    Sold out
                  </text>
                </g>
              )}
            </g>
          );
        })}

        <g>
          <circle cx={EATER.x} cy={EATER.y} r="11" fill="#fff" />
          <circle cx={EATER.x} cy={EATER.y - 3} r="3.2" fill="#1f4fd8" />
          <path d={`M${EATER.x - 5.5} ${EATER.y + 6} a5.5 5 0 0 1 11 0`} fill="#1f4fd8" />
        </g>
      </svg>
      <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-white/75">
        <span className={soldOut ? "font-medium text-[#d6ccff]" : "font-medium text-white"}>
          {soldOut ? "Jollof sold out at Mama Tola's. Lunch moved to Iya Basira in Fate." : "Today's plan: breakfast, lunch and a snack from vendors near Tanke."}
        </span>
        <span className="text-white/50">Sample vendors, schematic</span>
      </figcaption>
    </figure>
  );
}
