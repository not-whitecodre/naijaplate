"use client";

import { useEffect, useState } from "react";
import type { Enquiry, EnquiryStatus, SessionUser } from "@/lib/contract";
import { Icon } from "@/components/icons";
import { RequireSession } from "@/components/require-session";
import { isReadySupplier, readJson, sendJson } from "@/components/session";
import { StatusPill, timeAgo } from "@/components/supplier/parts";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { StateNotice } from "@/components/ui/notice";
import { PageSkeleton, Skeleton } from "@/components/ui/skeleton";

const ANSWERS: { status: EnquiryStatus; label: string }[] = [
  { status: "can_supply", label: "Can supply" },
  { status: "cannot_supply", label: "Can't supply" },
];

function EnquiriesSkeleton() {
  return (
    <PageSkeleton label="Loading enquiries">
      <div aria-hidden className="flex flex-col gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
            <div className="flex justify-between gap-3">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-7 w-16 rounded-full" />
            </div>
            <Skeleton className="h-4 w-full" />
            <div className="flex gap-2">
              <Skeleton className="h-11 flex-1 rounded-control" />
              <Skeleton className="h-11 flex-1 rounded-control" />
            </div>
          </div>
        ))}
      </div>
    </PageSkeleton>
  );
}

function Card({ e, locked, onChange }: { e: Enquiry; locked: boolean; onChange: (e: Enquiry) => void }) {
  const [busy, setBusy] = useState<EnquiryStatus | null>(null);

  async function answer(status: EnquiryStatus) {
    if (locked || busy) return;
    setBusy(status);
    try {
      onChange(await sendJson<Enquiry>(`/api/supplier/enquiries/${e.enquiryId}`, "PATCH", { status }));
      if (status !== "seen") toast(`Answered ${e.vendorName}.`);
    } catch (err) {
      toast(err instanceof Error && err.message ? err.message : "That didn't go through. Try again.");
    } finally {
      setBusy(null);
    }
  }

  const answered = e.status === "can_supply" || e.status === "cannot_supply";
  return (
    <li className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium break-words">{e.vendorName}</p>
          <p className="text-sm text-muted">
            {e.itemName ?? "General"} · {timeAgo(e.createdAt)}
          </p>
        </div>
        <StatusPill status={e.status} newLabel />
      </div>
      <p className="rounded-control bg-canvas px-3.5 py-2.5 text-[15px] leading-relaxed break-words">{e.note}</p>
      {!locked && (
        <div className="flex flex-wrap gap-2">
          {ANSWERS.map((a) => (
            <Button
              key={a.status}
              variant={e.status === a.status ? "primary" : "secondary"}
              icon={a.status === "can_supply" ? "check" : "x"}
              loading={busy === a.status}
              disabled={busy !== null && busy !== a.status}
              aria-pressed={e.status === a.status}
              onClick={() => void answer(a.status)}
              className="min-w-0 flex-1"
            >
              {a.label}
            </Button>
          ))}
          {e.status === "sent" && (
            <Button variant="ghost" loading={busy === "seen"} disabled={busy !== null && busy !== "seen"} onClick={() => void answer("seen")} className="w-full sm:w-auto">
              Mark as seen
            </Button>
          )}
        </div>
      )}
      {answered && !locked && <p className="text-[13px] text-muted">You can change your answer.</p>}
    </li>
  );
}

function List({ user }: { user: SessionUser }) {
  const [load, setLoad] = useState<{ kind: "loading" } | { kind: "error" } | { kind: "ready"; list: Enquiry[] }>({ kind: "loading" });

  async function fetchList() {
    setLoad({ kind: "loading" });
    try {
      const list = await fetch("/api/supplier/enquiries", { cache: "no-store" }).then((r) => readJson<Enquiry[]>(r));
      setLoad({ kind: "ready", list });
    } catch {
      setLoad({ kind: "error" });
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchList();
  }, []);

  const header = (
    <header className="flex flex-col gap-2">
      <h1 className="text-[30px] leading-tight font-semibold">Enquiries</h1>
      <p className="text-[15px] text-muted">Food vendors ask about your items here. Answer with one tap; they see your answer.</p>
    </header>
  );

  if (load.kind === "loading") return <EnquiriesSkeleton />;
  if (load.kind === "error") {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <StateNotice
          tone="danger"
          icon="offline"
          title="Couldn't load enquiries"
          live
          action={
            <Button variant="secondary" icon="refresh" onClick={() => void fetchList()}>
              Try again
            </Button>
          }
        >
          Check your connection, then try again.
        </StateNotice>
      </div>
    );
  }

  const list = load.list;
  const replace = (e: Enquiry) => setLoad({ kind: "ready", list: list.map((x) => (x.enquiryId === e.enquiryId ? e : x)) });

  return (
    <div className="flex flex-col gap-6">
      {header}
      {user.isSample && (
        <p className="flex items-start gap-2 rounded-control bg-warn-tint px-4 py-3 text-sm font-medium text-warn">
          <Icon name="info" size={18} className="mt-px shrink-0" />
          Sample accounts can&apos;t be changed.
        </p>
      )}
      {list.length === 0 ? (
        <StateNotice tone="neutral" icon="chat" title="No enquiries yet">
          When a vendor asks about your items, it shows up here.
        </StateNotice>
      ) : (
        <ul className="np-stagger flex flex-col gap-3">
          {list.map((e) => (
            <Card key={e.enquiryId} e={e} locked={user.isSample} onChange={replace} />
          ))}
        </ul>
      )}
    </div>
  );
}

export function SupplierEnquiries() {
  return (
    <RequireSession allow={isReadySupplier} fallback={<EnquiriesSkeleton />}>
      {(user) => <List user={user} />}
    </RequireSession>
  );
}
