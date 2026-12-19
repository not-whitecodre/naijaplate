"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { ChatLine, ChatReply, MealPlan } from "@/lib/contract";
import { AgentNote } from "@/components/agent-note";
import { Icon } from "@/components/icons";

/*
  "Ask about today's plan": one input, a few suggestions, the latest answer
  in the agent's voice, and earlier questions tucked away. Deliberately not
  a chat screen: the agent is a quiet layer on the plan.
*/

export type Suggestion = { label: string; send?: string; prefill?: string };

export const PLAN_SUGGESTIONS: Suggestion[] = [
  { label: "Why no fruit?", send: "Why no fruit?" },
  { label: "Swap a meal", prefill: "Swap the " },
  { label: "What's missing from my day?", send: "What's missing from my day?" },
];

const MIN = 2;
const MAX = 300;

type Pair = { q: string; a: string };

function pairsFrom(lines: ChatLine[]): Pair[] {
  const out: Pair[] = [];
  let q: string | null = null;
  for (const l of lines) {
    if (l.sender === "eater") q = l.text;
    else if (q !== null) {
      out.push({ q, a: l.text });
      q = null;
    }
  }
  return out;
}

export function AgentAsk({
  ask,
  history = [],
  suggestions = PLAN_SUGGESTIONS,
  onPlan,
  onAnswer,
  variant = "card",
  context,
}: {
  /** card: the inline card (design page). sheet: fills an AskSheet, history scrolls, the input stays at the bottom. */
  variant?: "card" | "sheet";
  /** One line saying what the agent is looking at (sheet only). */
  context?: ReactNode;
  /** Called when any answer arrives (for the "new answer" dot). */
  onAnswer?: () => void;
  ask: (text: string) => Promise<ChatReply>;
  /** Today's earlier conversation (GET /api/chat). */
  history?: ChatLine[];
  suggestions?: Suggestion[];
  /** Called with the new plan when the agent changed meals. */
  onPlan?: (plan: MealPlan) => void;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [earlier, setEarlier] = useState<Pair[]>(() => pairsFrom(history));
  const [latest, setLatest] = useState<{ q: string; reply: ChatReply } | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  const [failed, setFailed] = useState(false);

  // Keep earlier pairs in step if the history arrives after first render.
  const seeded = useRef(history.length > 0);
  useEffect(() => {
    if (!seeded.current && history.length > 0) {
      seeded.current = true;
      setEarlier(pairsFrom(history));
    }
  }, [history]);

  // After 8 seconds the agent is probably changing the plan.
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(t);
  }, [pending]);

  async function send(raw: string) {
    const q = raw.trim();
    if (q.length < MIN || pending) return;
    if (latest) setEarlier((e) => [...e, { q: latest.q, a: latest.reply.reply }]);
    setLatest(null);
    setFailed(false);
    setSlow(false);
    setPending(q);
    try {
      const reply = await ask(q.slice(0, MAX));
      setLatest({ q, reply });
      setText("");
      onAnswer?.();
      if (reply.status === "ok" && reply.plan) onPlan?.(reply.plan);
    } catch {
      setFailed(true);
      setText(q);
    } finally {
      setPending(null);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    void send(text);
  }

  function applySuggestion(s: Suggestion) {
    if (s.send) return void send(s.send);
    if (s.prefill) {
      setText(s.prefill);
      requestAnimationFrame(() => {
        const el = inputRef.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      });
    }
  }

  const busy = pending !== null;

  // Sheet: keep the newest exchange in view.
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [pending, latest, failed, earlier.length]);

  const form = (
    <form noValidate onSubmit={submit} className="flex gap-2">
      <label htmlFor={id} className="sr-only">
        Your question about today&apos;s plan
      </label>
      <input
        ref={inputRef}
        id={id}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Ask in English or Pidgin"
        maxLength={MAX}
        autoComplete="off"
        enterKeyHint="send"
        disabled={busy}
        className="min-h-13 w-full min-w-0 rounded-control border border-line-strong bg-surface px-4 text-base placeholder:text-muted/70 focus:border-agent focus:outline-none focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-agent/30 disabled:bg-canvas"
      />
      <button
        type="submit"
        disabled={text.trim().length < MIN || busy}
        className="grid size-13 shrink-0 place-items-center rounded-control bg-agent text-white transition-[opacity,transform] duration-150 active:scale-[0.96] disabled:opacity-40 motion-reduce:transition-none"
      >
        <Icon name="send" size={20} label="Ask" />
      </button>
    </form>
  );

  const status = (
    <div aria-live="polite" className="flex flex-col gap-3 empty:hidden">
      {(pending || latest) && (
        <p className="text-sm text-muted">
          You asked: <span className="font-medium text-ink">{pending ?? latest?.q}</span>
        </p>
      )}
      {pending && (
        <AgentNote compact>
          <span className="inline-flex items-center gap-2 text-agent">
            <span className="size-2 animate-pulse rounded-full bg-agent motion-reduce:animate-none" />
            {slow ? "Updating your plan…" : "Thinking about your plan…"}
          </span>
        </AgentNote>
      )}
      {latest && latest.reply.status === "ok" && (
        <AgentNote title={latest.reply.plan ? "Plan updated" : undefined}>{latest.reply.reply}</AgentNote>
      )}
      {latest && latest.reply.status === "offline" && (
        <p className="flex items-start gap-2 rounded-control bg-danger-tint px-4 py-3 text-sm font-medium text-danger">
          <Icon name="offline" size={18} className="mt-px" />
          {latest.reply.reply}
        </p>
      )}
      {failed && (
        <p role="alert" className="flex items-center gap-2 rounded-control bg-danger-tint px-4 py-3 text-sm font-medium text-danger">
          <Icon name="alert" size={18} />
          That didn&apos;t go through. Check your connection and try again.
        </p>
      )}
    </div>
  );

  if (variant === "sheet") {
    const empty = earlier.length === 0 && !pending && !latest && !failed;
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        {context && <p className="shrink-0 truncate border-b border-line bg-canvas px-5 py-2.5 text-[13px] text-muted">{context}</p>}
        <div ref={scroller} className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-5 py-5">
          {empty && (
            <p className="my-auto text-center text-[15px] text-muted text-pretty">
              Ask why a meal was picked, what your day is missing, or ask to swap a meal.
            </p>
          )}
          {earlier.length > 0 && (
            <ol className="flex flex-col gap-5">
              {earlier.map((p, i) => (
                <li key={`${i}-${p.q}`} className="flex flex-col gap-2">
                  <p className="text-sm text-muted">
                    You asked: <span className="font-medium text-ink">{p.q}</span>
                  </p>
                  <AgentNote compact>{p.a}</AgentNote>
                </li>
              ))}
            </ol>
          )}
          {status}
        </div>
        <div className="flex shrink-0 flex-col gap-2.5 border-t border-line px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
            {suggestions.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => applySuggestion(s)}
                disabled={busy}
                className="h-11 shrink-0 rounded-full border border-agent-line sm:h-10 bg-surface px-3.5 text-[13px] font-medium whitespace-nowrap text-agent hover:bg-agent-tint active:bg-agent-tint disabled:opacity-50"
              >
                {s.label}
              </button>
            ))}
          </div>
          {form}
        </div>
      </div>
    );
  }

  return (
    <section aria-labelledby={`${id}-h`} className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5 sm:p-6">
      <h2 id={`${id}-h`} className="flex items-center gap-2 text-lg font-medium">
        <span className="grid size-7 place-items-center rounded-full bg-agent text-white">
          <Icon name="spark" size={15} />
        </span>
        Ask about today&apos;s plan
      </h2>

      {form}

      <div className="flex flex-wrap gap-2">
        {suggestions.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => applySuggestion(s)}
            disabled={busy}
            className="min-h-11 rounded-full border border-agent-line bg-surface px-4 text-sm font-medium whitespace-nowrap text-agent hover:bg-agent-tint active:bg-agent-tint disabled:opacity-50"
          >
            {s.label}
          </button>
        ))}
      </div>

      {status}

      {earlier.length > 0 && (
        <details className="group rounded-control border border-line">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 text-sm font-medium text-muted [&::-webkit-details-marker]:hidden">
            Earlier today ({earlier.length})
            <Icon name="chevron-right" size={16} className="transition-transform group-open:rotate-90" />
          </summary>
          <ol className="flex flex-col gap-4 border-t border-line p-4">
            {[...earlier].reverse().map((p, i) => (
              <li key={`${i}-${p.q}`} className="flex flex-col gap-2">
                <p className="text-sm text-muted">
                  You asked: <span className="font-medium text-ink">{p.q}</span>
                </p>
                <AgentNote compact>{p.a}</AgentNote>
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}
