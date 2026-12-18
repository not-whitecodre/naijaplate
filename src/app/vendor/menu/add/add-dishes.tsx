"use client";

import { StepSkeleton } from "@/components/ui/skeleton";
import { useRef, useState } from "react";
import type { SessionUser } from "@/lib/contract";
import { Icon } from "@/components/icons";
import { MenuBuilder, StepHeading, type Frame } from "@/components/menu-builder/menu-builder";
import { RequireSession } from "@/components/require-session";
import { isReadyVendor, postJson } from "@/components/session";
import { toast } from "@/components/toast";
import { ButtonLink } from "@/components/ui/button";
import { SampleLocked } from "@/components/vendor-page";

/*
  Add dishes after setup: dish cards (or a pasted list), the agent checks
  them, the vendor fixes anything and answers any Yes/No food questions,
  then saves. Nothing is saved until the last button.
*/

type AddResult = { added: number; skipped: number; menuItemIds?: (string | null)[] };

const frame: Frame = ({ title, help, onBack, children }) => (
  <section key={title} className="np-step flex flex-col gap-6">
    {onBack ? (
      <button
        type="button"
        onClick={onBack}
        className="-ml-3 inline-flex min-h-11 items-center gap-1.5 self-start rounded-control px-3 text-sm font-medium text-primary hover:bg-primary-tint"
      >
        <Icon name="arrow-left" size={18} />
        Back
      </button>
    ) : (
      <ButtonLink href="/vendor/menu" variant="ghost" icon="arrow-left" className="-ml-3 self-start">
        Your menu
      </ButtonLink>
    )}
    <div className="flex flex-col gap-3">
      <StepHeading title={title} />
      {help && <div className="text-base leading-relaxed text-muted">{help}</div>}
    </div>
    {children}
  </section>
);

function Add({ user }: { user: SessionUser }) {
  const [done, setDone] = useState<{ added: number; skipped: number; photoFailures: number } | null>(null);
  const last = useRef<AddResult | null>(null); // read in onSaved, right after save in the same flow

  if (user.isSample) {
    return (
      <div className="flex flex-col gap-6">
        <StepHeading title="Add dishes" />
        <SampleLocked />
        <ButtonLink href="/vendor/menu" variant="secondary" icon="arrow-left" className="self-start">
          Back to your menu
        </ButtonLink>
      </div>
    );
  }

  if (done) {
    return (
      <section className="np-rise flex flex-col items-center gap-6 rounded-card border border-line bg-surface px-6 py-10 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-ok-tint text-ok">
          <Icon name="check" size={32} />
        </span>
        <div className="flex flex-col gap-2">
          <StepHeading title={done.added > 0 ? `Added ${done.added} ${done.added === 1 ? "dish" : "dishes"}` : "Nothing new to add"} />
          {done.skipped > 0 && (
            <p className="text-base text-muted">
              {done.skipped} {done.skipped === 1 ? "was" : "were"} already on your menu.
            </p>
          )}
          {done.added > 0 && <p className="text-base text-muted">People near you can see them now.</p>}
          {done.photoFailures > 0 && (
            <p className="text-base font-medium text-warn">
              {done.photoFailures === 1 ? "One photo" : `${done.photoFailures} photos`} didn&apos;t upload. Add {done.photoFailures === 1 ? "it" : "them"} from Menu, under Change.
            </p>
          )}
        </div>
        <ButtonLink href="/vendor/menu" size="lg" block iconAfter="arrow-right">
          See my menu
        </ButtonLink>
      </section>
    );
  }

  return (
    <MenuBuilder
      frame={frame}
      firstTitle="Add dishes"
      firstHelp="One card per dish. Only the name and price are needed; a photo, description and ingredients help people choose."
      saveVerb="Add to my menu"
      save={async (body) => {
        const res = await postJson<AddResult>("/api/vendor/menu/add", body);
        last.current = res;
        return res.menuItemIds;
      }}
      onSaved={({ photoFailures }) => {
        const added = last.current?.added ?? 0;
        toast(added > 0 ? `Added ${added} ${added === 1 ? "dish" : "dishes"} to your menu.` : "Your menu is saved.");
        setDone({ added, skipped: last.current?.skipped ?? 0, photoFailures });
      }}
    />
  );
}

export function AddDishes() {
  return (
    <RequireSession allow={isReadyVendor} fallback={<StepSkeleton label="Loading" />}>
      {(user) => <Add user={user} />}
    </RequireSession>
  );
}
