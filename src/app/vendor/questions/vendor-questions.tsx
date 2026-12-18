"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SessionUser, VendorNudge } from "@/lib/contract";
import { Icon, type IconName } from "@/components/icons";
import { RequireSession } from "@/components/require-session";
import { isReadyVendor, postJson, readJson } from "@/components/session";
import { SampleBadge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { ChoiceButton, ChoiceGrid } from "@/components/ui/choice-button";
import { StateNotice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";

/*
  The vendor's daily board: the agent's one-tap questions, one per screen.
  The answer sent is the option label exactly as the backend gave it.
*/

type AnswerResult = { ok: true; eatersReplanned: number };

function styleFor(label: string, index: number): { icon: IconName; tone: "ok" | "danger" | "primary" } {
  if (/sold out|^no\b/i.test(label)) return { icon: "x", tone: "danger" };
  if (/changed|wrong|update/i.test(label)) return { icon: "pencil", tone: "primary" };
  if (/^yes\b/i.test(label) || index === 0) return { icon: "check", tone: "ok" };
  return { icon: "chevron-right", tone: "primary" };
}

type Load = { kind: "loading" } | { kind: "error" } | { kind: "ready"; nudges: VendorNudge[] };

function Board({ user }: { user: SessionUser }) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [index, setIndex] = useState(0);
  const [sending, setSending] = useState<string | null>(null);
  const [answered, setAnswered] = useState<{ label: string; replanned: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const fetchNudges = useCallback(async () => {
    setLoad({ kind: "loading" });
    try {
      const nudges = await fetch("/api/vendor/nudges", { cache: "no-store" }).then((r) => readJson<VendorNudge[]>(r));
      setLoad({ kind: "ready", nudges });
      setIndex(0);
      setAnswered(null);
    } catch {
      setLoad({ kind: "error" });
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchNudges();
  }, [fetchNudges]);

  useEffect(() => {
    if (index > 0) headingRef.current?.focus();
  }, [index]);

  async function answer(nudge: VendorNudge, label: string) {
    if (sending) return;
    setSending(label);
    setError(null);
    try {
      const res = await postJson<AnswerResult>(`/api/vendor/nudges/${encodeURIComponent(nudge.nudgeId)}`, { answer: label });
      setAnswered({ label, replanned: res.eatersReplanned });
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't go through. Try again.");
    } finally {
      setSending(null);
    }
  }

  if (load.kind === "loading") return <QuestionSkeleton />;
  if (load.kind === "error") {
    return (
      <StateNotice
        tone="danger"
        icon="offline"
        title="Couldn't load your questions"
        live
        action={<Button variant="secondary" icon="refresh" onClick={() => void fetchNudges()}>Try again</Button>}
      >
        Check your connection, then try again.
      </StateNotice>
    );
  }

  const total = load.nudges.length;
  const nudge = load.nudges[index];

  return (
    <div className="flex flex-col gap-8">
      {user.isSample && <SampleBadge />}

      {!nudge && (
        <div className="flex flex-col gap-8">
          <section className="flex items-start gap-4 rounded-card border border-line bg-surface p-5">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ok-tint text-ok">
              <Icon name="check" size={22} />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h2 ref={headingRef} tabIndex={-1} className="text-[22px] leading-tight font-medium focus:outline-none">
                {total > 0 ? "All done for now" : "No questions today"}
              </h2>
              <p className="text-[15px] text-muted">
                {total > 0 ? "Thank you. People near you see your answers straight away." : "I'll ask when something needs checking."}
              </p>
              <button
                type="button"
                onClick={() => void fetchNudges()}
                className="mt-1 inline-flex min-h-11 items-center gap-1.5 self-start rounded-control px-2 -ml-2 text-sm font-medium text-primary hover:bg-primary-tint"
              >
                <Icon name="refresh" size={16} />
                Check again
              </button>
            </div>
          </section>
          <ButtonLink href="/vendor" variant="secondary" icon="arrow-left" className="self-start">
            Back to overview
          </ButtonLink>
        </div>
      )}

      {nudge && (
        <section className="flex flex-col gap-8" aria-live="polite">
          <div className="flex flex-col gap-3">
            <p className="text-sm font-medium text-muted">
              Question {index + 1} of {total}
            </p>
            <h2 ref={headingRef} tabIndex={-1} className="w-full text-[28px] leading-[1.15] font-medium text-pretty focus:outline-none">
              {nudge.question}
            </h2>
          </div>

          {!answered ? (
            <ChoiceGrid columns={1}>
              {nudge.options.map((label, i) => {
                const s = styleFor(label, i);
                return (
                  <ChoiceButton
                    key={label}
                    layout="row"
                    icon={s.icon}
                    tone={s.tone}
                    selected={sending === label}
                    disabled={sending !== null}
                    onClick={() => void answer(nudge, label)}
                  >
                    {sending === label ? "Saving…" : label}
                  </ChoiceButton>
                );
              })}
            </ChoiceGrid>
          ) : (
            <div className="flex flex-col gap-6">
              <div role="status" className="flex items-start gap-3 rounded-card bg-ok-tint p-5 text-ok">
                <Icon name="check" size={22} className="mt-0.5" />
                <div className="flex flex-col gap-1">
                  <p className="font-medium">Saved: {answered.label}</p>
                  <p className="text-sm text-ink/75">
                    {answered.replanned > 0
                      ? `${answered.replanned} ${answered.replanned === 1 ? "person's plan is" : "people's plans are"} being updated.`
                      : "People near you see it straight away."}
                  </p>
                </div>
              </div>
              <Button
                size="lg"
                block
                iconAfter="arrow-right"
                onClick={() => {
                  setAnswered(null);
                  setIndex(index + 1);
                }}
              >
                {index + 1 < total ? "Next question" : "Finish"}
              </Button>
            </div>
          )}

          {error && (
            <p role="alert" className="flex items-center gap-2 rounded-control bg-danger-tint px-4 py-3 text-sm font-medium text-danger">
              <Icon name="alert" size={18} />
              {error}
            </p>
          )}
        </section>
      )}
    </div>
  );
}

/** Shaped like a real question: the count, a two-line question, three answers. */
function QuestionSkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true">
      <span className="sr-only" role="status">
        Loading your questions
      </span>
      <div className="flex flex-col gap-3" aria-hidden>
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-3/5" />
      </div>
      <div className="flex flex-col gap-3" aria-hidden>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-16 rounded-card" />
        ))}
      </div>
    </div>
  );
}

export function VendorQuestions() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-[30px] leading-tight font-semibold">Questions</h1>
        <p className="max-w-prose text-[15px] leading-relaxed text-muted">Quick checks from the agent about your menu. One tap each.</p>
      </div>
      <RequireSession allow={isReadyVendor} fallback={<QuestionSkeleton />}>
        {(user) => <Board user={user} />}
      </RequireSession>
    </div>
  );
}
