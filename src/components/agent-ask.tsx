"use client";

import { useId, useState, type FormEvent } from "react";
import type { ChatReply } from "@/lib/contract";
import { AgentNote } from "@/components/agent-note";
import { Icon } from "@/components/icons";

/*
  Ask the agent a short question under the plan. Not a chat screen:
  one question, one answer, in the agent's voice.
*/
export function AgentAsk({
  onAsk,
  suggestions = [],
}: {
  onAsk: (message: string) => Promise<ChatReply>;
  suggestions?: string[];
}) {
  const id = useId();
  const [text, setText] = useState("");
  const [asked, setAsked] = useState<string | null>(null);
  const [state, setState] = useState<
    { kind: "idle" } | { kind: "thinking" } | { kind: "done"; reply: ChatReply } | { kind: "error" }
  >({ kind: "idle" });

  async function ask(message: string) {
    const q = message.trim();
    if (!q || state.kind === "thinking") return;
    setAsked(q);
    setState({ kind: "thinking" });
    try {
      setState({ kind: "done", reply: await onAsk(q) });
      setText("");
    } catch {
      setState({ kind: "error" });
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    void ask(text);
  }

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={submit} className="flex flex-col gap-2">
        <label htmlFor={id} className="text-sm font-semibold">
          Ask the agent about today
        </label>
        <div className="flex gap-2">
          <input
            id={id}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="For example: why no fruit?"
            maxLength={300}
            autoComplete="off"
            className="min-h-13 w-full min-w-0 rounded-control border border-line-strong bg-surface px-4 text-base placeholder:text-muted/70 focus:border-agent focus:outline-none"
          />
          <button
            type="submit"
            disabled={!text.trim() || state.kind === "thinking"}
            className="grid size-13 shrink-0 place-items-center rounded-control bg-agent text-white transition-opacity disabled:opacity-40"
          >
            <Icon name="send" size={20} label="Ask" />
          </button>
        </div>
      </form>

      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => void ask(s)}
              disabled={state.kind === "thinking"}
              className="min-h-11 rounded-full border border-agent-line bg-surface px-4 text-sm font-medium text-agent hover:bg-agent-tint active:bg-agent-tint disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <div aria-live="polite" className="flex flex-col gap-2 empty:hidden">
        {asked && state.kind !== "idle" && (
          <p className="self-end rounded-control bg-canvas px-3 py-2 text-sm text-muted">
            You asked: <span className="font-medium text-ink">{asked}</span>
          </p>
        )}
        {state.kind === "thinking" && (
          <AgentNote compact>
            <span className="inline-flex items-center gap-2 text-agent">
              <span className="size-2 animate-pulse rounded-full bg-agent motion-reduce:animate-none" />
              Thinking about your day…
            </span>
          </AgentNote>
        )}
        {state.kind === "done" && state.reply.status === "ok" && (
          <AgentNote>{state.reply.reply}</AgentNote>
        )}
        {state.kind === "done" && state.reply.status === "offline" && (
          <p className="flex items-center gap-2 rounded-control bg-danger-tint px-3 py-2.5 text-sm font-medium text-danger">
            <Icon name="offline" size={18} />
            The planner is offline, so it can&apos;t answer right now.
          </p>
        )}
        {state.kind === "error" && (
          <p className="flex items-center gap-2 rounded-control bg-danger-tint px-3 py-2.5 text-sm font-medium text-danger">
            <Icon name="alert" size={18} />
            That didn&apos;t go through. Check your connection and try again.
          </p>
        )}
      </div>
    </div>
  );
}
