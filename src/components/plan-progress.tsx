"use client";

import { useEffect, useState } from "react";
import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";

/*
  Honest waiting for a plan (about 15 to 20 s). The steps advance on
  timers, not real events: they describe what the agent does, in order,
  without claiming to know exactly where it is. No spinner-only screens.
*/

const STEPS = [
  { at: 0, text: "Looking at vendors near you" },
  { at: 5_000, text: "Checking your budget and what you avoid" },
  { at: 10_000, text: "Writing your reasons" },
];
const SLOW_AT = 25_000;

function useElapsedStep() {
  const [step, setStep] = useState(0);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timers = [
      ...STEPS.slice(1).map((s, i) => setTimeout(() => setStep(i + 1), s.at)),
      setTimeout(() => setSlow(true), SLOW_AT),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);
  return { step, slow };
}

export function PlanProgress({ title, compact }: { title?: string; compact?: boolean }) {
  const { step, slow } = useElapsedStep();

  return (
    <div
      role="status"
      aria-live="polite"
      className={cx(
        "flex flex-col rounded-card border border-agent-line bg-agent-tint",
        compact ? "gap-3 p-4" : "gap-5 p-6",
      )}
    >
      {title && <p className={cx("font-display font-medium text-agent", compact ? "text-base" : "text-xl")}>{title}</p>}
      <ol className="flex flex-col gap-2.5">
        {STEPS.map((s, i) => {
          const done = i < step;
          const current = i === step;
          return (
            <li
              key={s.text}
              aria-current={current ? "step" : undefined}
              className={cx(
                "flex items-center gap-3 text-[15px] leading-snug",
                done && "text-ink/70",
                current && "font-medium text-ink",
                !done && !current && "text-muted/80",
              )}
            >
              <span
                aria-hidden
                className={cx(
                  "grid size-6 shrink-0 place-items-center rounded-full",
                  done && "bg-agent text-white",
                  current && "bg-surface ring-2 ring-agent",
                  !done && !current && "bg-surface ring-1 ring-agent-line",
                )}
              >
                {done && <Icon name="check" size={14} />}
                {current && <span className="size-2 animate-pulse rounded-full bg-agent motion-reduce:animate-none" />}
              </span>
              <span>
                {s.text}
                {current ? "…" : ""}
                <span className="sr-only">{done ? " (done)" : current ? " (now)" : ""}</span>
              </span>
            </li>
          );
        })}
      </ol>
      {slow && <p className="text-sm text-ink/75">Still working. This can take up to a minute.</p>}
    </div>
  );
}
