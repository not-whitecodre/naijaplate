"use client";

import { StepSkeleton } from "@/components/ui/skeleton";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { SessionUser } from "@/lib/contract";
import { cx } from "@/components/cx";
import { Icon, type IconName } from "@/components/icons";
import { RequireSession } from "@/components/require-session";
import { nextPathFor } from "@/components/session";
import { chooseRole } from "@/mocks/api";

type Pick = "eater" | "vendor" | "supplier";
const CHOICES: { role: Pick; icon: IconName; title: string; detail: string }[] = [
  {
    role: "eater",
    icon: "plate",
    title: "I want to eat well on a budget",
    detail: "Get a daily meal plan from vendors near you, or a dish to cook at home.",
  },
  {
    role: "vendor",
    icon: "store",
    title: "I sell food",
    detail: "Put your menu in front of people nearby. Just type it, no forms.",
  },
  {
    role: "supplier",
    icon: "crate",
    title: "I sell ingredients",
    detail: "You sell ingredients to food vendors. Keep a price list they can see.",
  },
];

function Choice({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [busy, setBusy] = useState<Pick | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function pick(role: Pick) {
    if (busy) return;
    setBusy(role);
    setError(null);
    try {
      const updated = await chooseRole(role);
      router.push(nextPathFor(updated));
    } catch {
      setError("That didn't go through. Check your connection and try again.");
      setBusy(null);
    }
  }

  // Coming from /signup with a choice already made: go straight on.
  const params = useSearchParams();
  const preset = params.get("as");
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (user.role !== null) router.replace(nextPathFor(user));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    else if (preset === "eater" || preset === "vendor" || preset === "supplier") void pick(preset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const first = user.displayName.split(/\s+/)[0];

  return (
    <section className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h1 className="text-[30px] leading-tight font-semibold lg:text-[36px]">Welcome{first ? `, ${first}` : ""}</h1>
        <p className="text-[17px] leading-relaxed text-muted">What brings you to NaijaPlate?</p>
      </div>

      <ul className="flex flex-col gap-3">
        {CHOICES.map((c) => (
          <li key={c.role}>
            <button
              type="button"
              onClick={() => void pick(c.role)}
              disabled={busy !== null}
              aria-busy={busy === c.role || undefined}
              className={cx(
                "flex w-full items-center gap-4 rounded-card border bg-surface px-4 py-4 text-left sm:px-5 whitespace-normal transition-colors duration-150",
                busy === c.role ? "border-primary bg-primary-tint ring-1 ring-primary" : "border-line hover:border-primary active:border-primary",
                "disabled:cursor-not-allowed",
                busy && busy !== c.role && "opacity-50",
              )}
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-tint text-primary">
                <Icon name={c.icon} size={22} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-[17px] leading-snug font-medium">{c.title}</span>
                <span className="text-sm leading-snug text-muted">{c.detail}</span>
              </span>
              <Icon
                name={busy === c.role ? "refresh" : "arrow-right"}
                className={cx("text-muted", busy === c.role && "animate-spin text-primary motion-reduce:animate-none")}
              />
            </button>
          </li>
        ))}
      </ul>

      {error && (
        <p role="alert" className="flex items-center gap-2 rounded-control bg-danger-tint px-4 py-3 text-sm font-medium text-danger">
          <Icon name="alert" size={18} />
          {error}
        </p>
      )}

      <p className="text-sm text-muted">Pick the one you came for.</p>
    </section>
  );
}

export function WelcomeChoice() {
  return <RequireSession fallback={<StepSkeleton label="Loading" />}>{(user) => <Choice user={user} />}</RequireSession>;
}
