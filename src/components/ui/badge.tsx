import type { ReactNode } from "react";
import { cx } from "@/components/cx";
import { Icon, type IconName } from "@/components/icons";

// Status in words plus an icon, so colour is never the only signal.
export type Tone = "neutral" | "primary" | "ok" | "warn" | "danger" | "agent";

const tones: Record<Tone, string> = {
  neutral: "bg-canvas text-muted",
  primary: "bg-primary-tint text-primary",
  ok: "bg-ok-tint text-ok",
  warn: "bg-warn-tint text-warn",
  danger: "bg-danger-tint text-danger",
  agent: "bg-agent-tint text-agent",
};

export function Badge({
  tone = "neutral",
  icon,
  children,
  className,
}: {
  tone?: Tone;
  icon?: IconName;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {icon && <Icon name={icon} size={14} />}
      {children}
    </span>
  );
}

// Ready-made statuses used across screens.
export const OpenBadge = ({ open, opensAt }: { open: boolean; opensAt?: string | null }) =>
  open ? (
    <Badge tone="ok" icon="check">
      Open now
    </Badge>
  ) : (
    <Badge tone="neutral" icon="clock">
      {opensAt ? `Closed · opens ${opensAt}` : "Closed"}
    </Badge>
  );

export const SoldOutBadge = () => (
  <Badge tone="danger" icon="x">
    Sold out today
  </Badge>
);

export const ApproximateBadge = () => (
  <Badge tone="warn" icon="info">
    Approximate
  </Badge>
);

export const StalePriceBadge = () => (
  <Badge tone="warn" icon="clock">
    Price may have changed
  </Badge>
);

export function RoleLabel({ role }: { role: "eater" | "vendor" | "supplier" | "admin" }) {
  const map = {
    eater: { icon: "user", text: "Eater" },
    vendor: { icon: "store", text: "Vendor" },
    supplier: { icon: "crate", text: "Supplier" },
    admin: { icon: "switch", text: "Admin" },
  } as const;
  return (
    <Badge tone={role === "supplier" ? "ok" : "primary"} icon={map[role].icon}>
      {map[role].text}
    </Badge>
  );
}

/** Shown wherever a "Try a sample account" user is displayed. */
export const SampleBadge = () => (
  <Badge tone="warn" icon="info">
    Sample account
  </Badge>
);

/** The one "Sample data" tag, same words everywhere seeded vendors, prices or accounts show. */
export const SampleDataTag = () => (
  <Badge tone="warn" icon="info">
    Sample data
  </Badge>
);

export const SAMPLE_DATA_LINE = "Sample vendors, sample suppliers, sample accounts and their prices are fictional.";
