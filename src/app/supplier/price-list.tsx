"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Enquiry, SupplierItem, SupplierProfile } from "@/lib/contract";
import { Dialog } from "@/components/dialog";
import { Icon } from "@/components/icons";
import { RequireSession } from "@/components/require-session";
import { isReadySupplier, postJson, readJson, sendJson } from "@/components/session";
import { ItemFields, itemProblem, priceOf, priceText, StockSwitch } from "@/components/supplier/parts";
import { toast } from "@/components/toast";
import { SampleBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StateNotice } from "@/components/ui/notice";
import { Price } from "@/components/ui/price";
import { ListSkeleton, PageSkeleton } from "@/components/ui/skeleton";

type Draft = { name: string; unit: string; price: string };
const errText = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

/** Add or change one item in a small sheet. */
function ItemSheet({
  item,
  onClose,
  onSaved,
  onDeleted,
}: {
  item: SupplierItem | null; // null: a new item
  onClose: () => void;
  onSaved: (i: SupplierItem) => void;
  onDeleted: (id: string) => void;
}) {
  const [draft, setDraft] = useState<Draft>(
    item ? { name: item.name, unit: item.unit, price: priceText(item.priceNgn) } : { name: "", unit: "", price: "" },
  );
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const problem = itemProblem(draft);

  async function save() {
    setTried(true);
    if (problem || busy) return;
    setBusy("save");
    setError(null);
    const body = { name: draft.name.trim(), unit: draft.unit.trim(), priceNgn: priceOf(draft.price) };
    try {
      const saved = item
        ? await sendJson<SupplierItem>(`/api/supplier/items/${item.itemId}`, "PATCH", body)
        : await postJson<SupplierItem>("/api/supplier/items", body);
      onSaved(saved);
      toast(item ? `${saved.name} saved.` : `${saved.name} added.`);
    } catch (e) {
      setError(errText(e, "That didn't save. Try again."));
      setBusy(null);
    }
  }

  async function remove() {
    if (!item || busy) return;
    setBusy("delete");
    setError(null);
    try {
      await sendJson(`/api/supplier/items/${item.itemId}`, "DELETE");
      onDeleted(item.itemId);
      toast(`${item.name} removed.`);
    } catch (e) {
      setError(errText(e, "That didn't go through. Try again."));
      setBusy(null);
    }
  }

  return (
    <Dialog title={item ? `Change ${item.name}` : "Add an item"} onClose={onClose}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
        className="flex flex-col gap-4 px-2 pt-1"
      >
        <ItemFields idPrefix="sheet" value={draft} onChange={setDraft} showErrors={tried} />
        {tried && problem && <p className="text-sm font-medium text-danger">{problem}</p>}
        {error && (
          <p role="alert" className="rounded-control bg-danger-tint px-3 py-2 text-sm font-medium text-danger">
            {error}
          </p>
        )}
        <div className="flex gap-3 [&>button]:flex-1">
          <Button type="submit" loading={busy === "save"}>
            {item ? "Save" : "Add"}
          </Button>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </div>
        {item &&
          (confirm ? (
            <div className="flex flex-col gap-2 rounded-control bg-danger-tint p-3">
              <p className="text-sm font-medium text-danger">Remove {item.name} from your price list?</p>
              <div className="flex gap-2 [&>button]:flex-1">
                <Button type="button" variant="danger" loading={busy === "delete"} onClick={() => void remove()}>
                  Remove
                </Button>
                <Button type="button" variant="secondary" onClick={() => setConfirm(false)}>
                  Keep it
                </Button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirm(true)}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-control text-sm font-medium text-danger hover:bg-danger-tint"
            >
              <Icon name="x" size={16} />
              Remove this item
            </button>
          ))}
      </form>
    </Dialog>
  );
}

function Prices() {
  const [load, setLoad] = useState<{ kind: "loading" } | { kind: "error" } | { kind: "ready"; p: SupplierProfile }>({ kind: "loading" });
  const [newCount, setNewCount] = useState(0);
  const [sheet, setSheet] = useState<{ item: SupplierItem | null } | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  async function fetchAll() {
    setLoad({ kind: "loading" });
    try {
      const p = await fetch("/api/supplier/me", { cache: "no-store" }).then((r) => readJson<SupplierProfile>(r));
      setLoad({ kind: "ready", p });
    } catch {
      setLoad({ kind: "error" });
    }
    fetch("/api/supplier/enquiries", { cache: "no-store" })
      .then((r) => readJson<Enquiry[]>(r))
      .then((list) => setNewCount(list.filter((e) => e.status === "sent").length))
      .catch(() => setNewCount(0));
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchAll();
  }, []);

  if (load.kind === "loading") return <PriceListSkeleton />;
  if (load.kind === "error") {
    return (
      <StateNotice
        tone="danger"
        icon="offline"
        title="Couldn't load your price list"
        live
        action={
          <Button variant="secondary" icon="refresh" onClick={() => void fetchAll()}>
            Try again
          </Button>
        }
      >
        Check your connection, then try again.
      </StateNotice>
    );
  }

  const p = load.p;
  const locked = p.isSample;
  const setItems = (items: SupplierItem[]) => setLoad({ kind: "ready", p: { ...p, items } });

  async function toggle(i: SupplierItem) {
    if (locked || saving) return;
    const next = !i.inStock;
    setSaving(i.itemId);
    setItems(p.items.map((x) => (x.itemId === i.itemId ? { ...x, inStock: next } : x))); // optimistic
    try {
      await sendJson<SupplierItem>(`/api/supplier/items/${i.itemId}`, "PATCH", { inStock: next });
    } catch (e) {
      setItems(p.items.map((x) => (x.itemId === i.itemId ? { ...x, inStock: i.inStock } : x)));
      toast(errText(e, `Couldn't change ${i.name}. Try again.`));
    } finally {
      setSaving(null);
    }
  }

  const inStock = p.items.filter((i) => i.inStock).length;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-muted">{p.areaName}</p>
          {p.isSample && <SampleBadge />}
        </div>
        <h1 className="text-[30px] leading-tight font-semibold text-pretty">{p.businessName}</h1>
        {p.description && <p className="text-[15px] text-muted">{p.description}</p>}
      </header>

      {locked && (
        <p className="flex items-start gap-2 rounded-control bg-warn-tint px-4 py-3 text-sm font-medium text-warn">
          <Icon name="info" size={18} className="mt-px shrink-0" />
          Sample accounts can&apos;t be changed.
        </p>
      )}

      <Link
        href="/supplier/enquiries"
        className="flex min-h-14 items-center gap-3 rounded-card border border-line bg-surface px-4 py-3 hover:border-primary"
      >
        <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-agent-tint text-agent">
          <Icon name="chat" size={19} />
          {newCount > 0 && <span aria-hidden className="absolute -top-0.5 -right-0.5 size-3 rounded-full border-2 border-surface bg-agent" />}
        </span>
        <span className="min-w-0 flex-1 text-[15px] font-medium">
          {newCount > 0 ? `${newCount} new ${newCount === 1 ? "enquiry" : "enquiries"} from vendors` : "Enquiries from vendors"}
        </span>
        <Icon name="chevron-right" size={18} className="text-muted" />
      </Link>

      <section aria-labelledby="prices-h" className="flex flex-col gap-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 id="prices-h" className="text-xl font-medium">
              Price list
            </h2>
            <p className="text-sm text-muted">
              {inStock} of {p.items.length} in stock
            </p>
          </div>
          {!locked && (
            <Button icon="plus" onClick={() => setSheet({ item: null })}>
              Add item
            </Button>
          )}
        </div>

        {p.items.length === 0 ? (
          <StateNotice tone="neutral" icon="list" title="Your price list is empty" action={!locked ? <Button icon="plus" onClick={() => setSheet({ item: null })}>Add item</Button> : undefined}>
            Add what you sell, so vendors near you can see it.
          </StateNotice>
        ) : (
          <ul className="np-stagger flex flex-col divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            {p.items.map((i) => (
              <li key={i.itemId} className="flex items-center gap-2 py-2 pr-3 pl-1">
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => setSheet({ item: i })}
                  className="flex min-h-12 min-w-0 flex-1 flex-col justify-center rounded-control px-3 py-1.5 text-left enabled:hover:bg-canvas"
                >
                  <span className={i.inStock ? "truncate font-medium" : "truncate font-medium text-muted"}>{i.name}</span>
                  <span className="flex items-center gap-1.5 truncate text-sm text-muted">
                    <Price amount={i.priceNgn} className="text-sm text-ink" />
                    <span aria-hidden>·</span>
                    <span className="truncate">{i.unit}</span>
                  </span>
                  {!locked && <span className="sr-only">Change {i.name}</span>}
                </button>
                <StockSwitch name={i.name} on={i.inStock} disabled={locked || saving === i.itemId} onToggle={() => void toggle(i)} />
              </li>
            ))}
          </ul>
        )}
        <p className="text-[13px] text-muted">Vendors see your prices as you set them. NaijaPlate doesn&apos;t check or change them.</p>
      </section>

      {sheet && (
        <ItemSheet
          item={sheet.item}
          onClose={() => setSheet(null)}
          onSaved={(saved) => {
            const exists = p.items.some((x) => x.itemId === saved.itemId);
            setItems(exists ? p.items.map((x) => (x.itemId === saved.itemId ? saved : x)) : [...p.items, saved]);
            setSheet(null);
          }}
          onDeleted={(id) => {
            setItems(p.items.filter((x) => x.itemId !== id));
            setSheet(null);
          }}
        />
      )}
    </div>
  );
}

function PriceListSkeleton() {
  return (
    <PageSkeleton label="Loading your price list">
      <ListSkeleton rows={5} thumb={false} label="" />
    </PageSkeleton>
  );
}

export function PriceList() {
  return (
    <RequireSession allow={isReadySupplier} fallback={<PriceListSkeleton />}>
      {() => <Prices />}
    </RequireSession>
  );
}
