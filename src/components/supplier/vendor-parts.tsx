"use client";

import { useState } from "react";
import type { Enquiry } from "@/lib/contract";
import { Dialog } from "@/components/dialog";
import { Icon } from "@/components/icons";
import { postJson } from "@/components/session";
import { NOTE_MAX, NOTE_MIN, StatusPill, timeAgo } from "@/components/supplier/parts";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { TextArea } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";

/** "Ask about this": a short note to a supplier, about one item or in general. */
export function EnquirySheet({
  supplierId,
  supplierName,
  item,
  onClose,
  onSent,
}: {
  supplierId: string;
  supplierName: string;
  item: { itemId: string; name: string } | null;
  onClose: () => void;
  onSent: (e: Enquiry) => void;
}) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clean = note.trim();
  const short = clean.length < NOTE_MIN;

  async function send() {
    if (short || busy) return;
    setBusy(true);
    setError(null);
    try {
      const e = await postJson<Enquiry>(`/api/suppliers/${supplierId}/enquiries`, { ...(item ? { itemId: item.itemId } : {}), note: clean });
      onSent(e);
      toast("Enquiry sent.");
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "That didn't send. Try again.");
      setBusy(false);
    }
  }

  return (
    <Dialog title={item ? `Ask about ${item.name}` : `Ask ${supplierName}`} onClose={onClose}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        className="flex flex-col gap-4 px-2 pt-1"
      >
        <TextArea
          label="Your note"
          hint={`Say what you need, for example: 2 bags, pick up Friday. Please don't put phone numbers here. ${note.length} of ${NOTE_MAX}.`}
          value={note}
          onChange={(e) => {
            setNote(e.target.value.slice(0, NOTE_MAX));
            setError(null);
          }}
          maxLength={NOTE_MAX}
          rows={3}
          autoFocus
          error={error ?? undefined}
        />
        <p className="text-[13px] text-muted">{supplierName} sees your shop name and this note, and answers Can supply or Can&apos;t supply.</p>
        <div className="flex gap-3 [&>button]:flex-1">
          <Button type="submit" icon="send" loading={busy} disabled={short}>
            Send
          </Button>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** The vendor's own enquiries, each with the supplier's answer. */
export function MyEnquiries({ list, failed }: { list: Enquiry[] | null; failed?: boolean }) {
  return (
    <section aria-labelledby="mine-h" className="flex flex-col gap-3">
      <h2 id="mine-h" className="text-lg font-medium">
        Your enquiries
      </h2>
      {failed ? (
        <p className="text-sm text-muted">Couldn&apos;t load your enquiries just now.</p>
      ) : !list ? (
        <div aria-hidden className="flex flex-col gap-2">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-16 rounded-card" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <p className="rounded-card border border-dashed border-line-strong px-4 py-4 text-[15px] text-muted">
          You haven&apos;t asked a supplier anything yet. Open a supplier and tap Ask about this.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
          {list.map((e) => (
            <li key={e.enquiryId} className="flex items-start gap-3 px-4 py-3">
              <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-canvas text-muted">
                <Icon name="crate" size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-medium break-words">
                  {e.supplierName} <span className="font-normal text-muted">· {e.itemName ?? "General"}</span>
                </p>
                <p className="line-clamp-2 text-sm break-words text-muted">{e.note}</p>
                <p className="text-[13px] text-muted">{timeAgo(e.updatedAt)}</p>
              </div>
              <StatusPill status={e.status} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
