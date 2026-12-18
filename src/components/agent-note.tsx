import type { ReactNode } from "react";
import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";

/*
  The agent's voice. Anything the AI wrote goes through AgentNote and
  nothing else does, so people always know when the agent is talking.
  The frontend never writes nutrition text of its own: pass the agent's
  words through untouched.
*/

export function AgentSignature({ label = "NaijaPlate agent" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wide text-agent">
      <span className="grid size-5 place-items-center rounded-full bg-agent text-white">
        <Icon name="spark" size={13} />
      </span>
      {label}
    </span>
  );
}

export function AgentNote({
  children,
  title,
  compact,
  label,
  className,
}: {
  /** The agent's words, unedited. */
  children: ReactNode;
  /** Optional plain heading written by the app, e.g. "How balanced is today". */
  title?: string;
  /** Slim version for a line under a meal. */
  compact?: boolean;
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "rounded-control border border-agent-line bg-agent-tint text-ink",
        compact ? "px-4 py-3" : "p-5",
        className,
      )}
    >
      <div className={cx("flex flex-wrap items-center justify-between gap-2", compact ? "mb-1.5" : "mb-2.5")}>
        <AgentSignature label={label} />
        {title && <span className="text-xs font-medium text-agent/80">{title}</span>}
      </div>
      <div className={cx("leading-relaxed break-words text-[#2b2160]", compact ? "text-sm" : "text-[15px]")}>
        {children}
      </div>
    </div>
  );
}
