import { Icon, type IconName } from "@/components/icons";

/*
  Hero illustration: one person in the middle, vendors around them,
  signal lines between. Decorative only (aria-hidden). Positions are in
  percent so it scales from 320px up.
*/

const NODES: { x: number; y: number; icon: IconName; label: string; tone: "ok" | "warn" | "plain" }[] = [
  { x: 21, y: 20, icon: "store", label: "Open now", tone: "ok" },
  { x: 79, y: 14, icon: "store", label: "Same area", tone: "plain" },
  { x: 80, y: 72, icon: "store", label: "10 min walk", tone: "plain" },
  { x: 21, y: 74, icon: "store", label: "Approximate", tone: "warn" },
  { x: 52, y: 92, icon: "home", label: "Cook at home", tone: "plain" },
];

const chip = {
  ok: "bg-ok-tint text-ok",
  warn: "bg-warn-tint text-warn",
  plain: "bg-surface text-muted",
};

export function NetworkIllustration() {
  return (
    <div aria-hidden className="relative mx-auto aspect-[5/4] w-full max-w-md overflow-x-clip select-none">
      <svg viewBox="0 0 100 80" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        {NODES.map((n) => (
          <line
            key={`${n.x}-${n.y}`}
            x1="50"
            y1="42"
            x2={n.x}
            y2={n.y * 0.8}
            stroke="#1F4FD8"
            strokeOpacity=".28"
            strokeWidth=".5"
            strokeDasharray="1.4 1.6"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <circle cx="50" cy="42" r="19" fill="#E8EEFD" />
        <circle cx="50" cy="42" r="30" fill="none" stroke="#E3E8F2" strokeWidth=".4" />
      </svg>

      {/* The eater */}
      <div className="absolute top-[52.5%] left-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2">
        <span className="grid size-16 place-items-center rounded-full bg-primary text-white shadow-[0_12px_28px_-12px_rgba(31,79,216,.7)]">
          <Icon name="user" size={28} />
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-agent-tint px-2.5 py-1 text-xs font-medium whitespace-nowrap text-agent">
          <Icon name="spark" size={13} />
          Plan ready
        </span>
      </div>

      {/* Vendors and home */}
      {NODES.map((n) => (
        <div
          key={n.label}
          className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5"
          style={{ left: `${n.x}%`, top: `${n.y}%` }}
        >
          <span className="grid size-11 place-items-center rounded-full border border-line bg-surface text-ink">
            <Icon name={n.icon} size={20} />
          </span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${chip[n.tone]}`}>
            {n.label}
          </span>
        </div>
      ))}
    </div>
  );
}
