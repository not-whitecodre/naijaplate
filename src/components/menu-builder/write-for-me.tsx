"use client";

import { useState } from "react";
import type { DescribeResult } from "@/lib/contract";
import { postJson } from "@/components/session";

/*
  "Write it for me" next to a dish description. The agent drafts one or two
  sentences from the dish name and ingredients only. An empty field takes the
  draft straight away; a field the vendor already wrote in asks first
  (Use this / Keep mine). The field stays editable and nothing is saved here.
*/
export function WriteForMe({
  name,
  ingredients,
  portion,
  current,
  max,
  onUse,
}: {
  name: string;
  ingredients: string[];
  portion?: string;
  current: string;
  max: number;
  onUse: (text: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offer, setOffer] = useState<string | null>(null);
  const [wrote, setWrote] = useState(false);

  async function write() {
    if (!name.trim()) return setError("Add the dish name first.");
    setBusy(true);
    setError(null);
    setOffer(null);
    try {
      const out = await postJson<DescribeResult>("/api/vendor/describe", {
        target: "dish",
        name: name.trim(),
        ingredients,
        portion: portion?.trim() || undefined,
      });
      if (out.status !== "ok") return setError("The writer is offline. Write it yourself for now.");
      const text = out.description.trim().slice(0, max);
      if (current.trim()) setOffer(text);
      else {
        onUse(text);
        setWrote(true);
      }
    } catch {
      setError("Couldn't write one just now. Try again, or write it yourself.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="-mt-2 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <button
          type="button"
          onClick={() => void write()}
          disabled={busy}
          aria-busy={busy || undefined}
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-agent-line bg-agent-tint px-3 text-[13px] font-medium text-agent disabled:opacity-60"
        >
          <span aria-hidden className={busy ? "size-2 animate-pulse rounded-full bg-agent motion-reduce:animate-none" : "size-2 rounded-full bg-agent"} />
          {busy ? "Writing…" : "Write it for me"}
        </button>
        {(wrote || offer) && <span className="text-[12px] text-muted">Suggested by the agent. Check it is true before you save.</span>}
      </div>
      <div aria-live="polite" className="empty:hidden">
        {error && <p className="text-sm font-medium text-danger">{error}</p>}
        {offer && (
          <div className="flex flex-col gap-2 rounded-control border border-agent-line bg-agent-tint p-3">
            <p className="text-[14px] leading-relaxed">{offer}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onUse(offer);
                  setOffer(null);
                  setWrote(true);
                }}
                className="min-h-10 rounded-control bg-agent px-3 text-[13px] font-medium text-white"
              >
                Use this
              </button>
              <button type="button" onClick={() => setOffer(null)} className="min-h-10 rounded-control px-3 text-[13px] font-medium text-agent">
                Keep mine
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
