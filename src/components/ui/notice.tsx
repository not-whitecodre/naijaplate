import type { ReactNode } from "react";
import { cx } from "@/components/cx";
import { Icon, type IconName } from "@/components/icons";

// Full-width state: offline, no profile, empty, error.
type NoticeTone = "danger" | "warn" | "primary" | "neutral";

const noticeTones: Record<NoticeTone, { box: string; icon: string }> = {
  danger: { box: "border-danger/20 bg-danger-tint", icon: "bg-surface text-danger" },
  warn: { box: "border-warn/25 bg-warn-tint", icon: "bg-surface text-warn" },
  primary: { box: "border-primary/15 bg-primary-tint", icon: "bg-surface text-primary" },
  neutral: { box: "border-line bg-surface", icon: "bg-canvas text-muted" },
};

export function StateNotice({
  tone = "neutral",
  icon,
  title,
  children,
  action,
  live,
}: {
  tone?: NoticeTone;
  icon: IconName;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  /** Announce to screen readers when it appears. */
  live?: boolean;
}) {
  return (
    <div
      role={live ? (tone === "danger" ? "alert" : "status") : undefined}
      className={cx("flex flex-col gap-4 rounded-card border p-5", noticeTones[tone].box)}
    >
      <div className="flex items-start gap-3">
        <span
          className={cx("grid size-11 shrink-0 place-items-center rounded-full", noticeTones[tone].icon)}
        >
          <Icon name={icon} size={22} />
        </span>
        <div className="flex min-w-0 flex-col gap-1 pt-1">
          <h3 className="text-lg leading-snug font-semibold">{title}</h3>
          {children && <div className="text-[15px] leading-relaxed text-ink/80">{children}</div>}
        </div>
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </div>
  );
}

// One quiet line of small print with an icon.
function FinePrint({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-[13px] leading-snug text-muted">
      <Icon name={icon} size={16} className="mt-px" />
      <span>{children}</span>
    </p>
  );
}

/** Required on every screen with food advice. Wording is fixed by the spec. */
export function Disclaimer() {
  return <FinePrint icon="info">General healthy-eating guidance, not medical advice.</FinePrint>;
}

/** Shown wherever avoid-foods or allergen tags matter. Wording is fixed by the spec. */
export function AllergenNote() {
  return (
    <FinePrint icon="alert">
      Allergen tags are suggested by the agent and confirmed by vendors. Confirm with the vendor.
    </FinePrint>
  );
}

/** Shown on a plan that came from a saved run, not a live model call. */
export function ReplayBanner() {
  return (
    <div
      role="note"
      className="flex items-center gap-2 rounded-control border border-warn/25 bg-warn-tint px-3 py-2.5 text-sm font-semibold text-warn"
    >
      <Icon name="refresh" size={18} />
      Replayed from a saved agent run
    </div>
  );
}
