"use client";

import { TimeSelect } from "@/components/ui/select";
import { toast } from "@/components/toast";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { Area, SessionUser, ShopDetails, VendorType } from "@/lib/contract";
import { AreaPicker, LandmarkField } from "@/components/eater-fields";
import { Icon } from "@/components/icons";
import { RequireSession } from "@/components/require-session";
import { isReadyVendor, readJson, sendJson } from "@/components/session";
import { Button } from "@/components/ui/button";
import { ChoiceButton, ChoiceGrid } from "@/components/ui/choice-button";
import { TextField } from "@/components/ui/field";
import { StateNotice } from "@/components/ui/notice";
import { LoadingCard } from "@/components/ui/skeleton";
import { DaysPicker, VENDOR_TYPES } from "@/components/vendor-flow";
import { SampleLocked, VendorPageHead } from "@/components/vendor-page";
import { PhotoUpload } from "@/components/photo-upload";

function Section({ title, help, children }: { title: string; help?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5 border-t border-line pt-8 first:border-0 first:pt-0">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-xl font-medium">{title}</h2>
        {help && <p className="text-[15px] text-muted">{help}</p>}
      </div>
      {children}
    </section>
  );
}

function Form({ shop, areas, locked }: { shop: ShopDetails; areas: Area[]; locked: boolean }) {
  const [name, setName] = useState(shop.businessName);
  const [type, setType] = useState<VendorType>(shop.vendorType);
  const [areaId, setAreaId] = useState(shop.areaId);
  const [landmark, setLandmark] = useState(shop.landmark ?? "");
  const [days, setDays] = useState(shop.openDays);
  const [from, setFrom] = useState(shop.openFrom ?? "");
  const [to, setTo] = useState(shop.openTo ?? "");
  const [saved, setSaved] = useState(shop);
  const [cover, setCover] = useState(shop.coverImageUrl);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const edit =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setDone(false);
    };

  const patch = {
    ...(name.trim() !== saved.businessName ? { businessName: name.trim() } : {}),
    ...(type !== saved.vendorType ? { vendorType: type } : {}),
    ...(areaId !== saved.areaId ? { areaId } : {}),
    ...((landmark.trim() || null) !== saved.landmark ? { landmark: landmark.trim() || null } : {}),
    ...(days.join() !== saved.openDays.join() ? { openDays: days } : {}),
    ...((from || null) !== saved.openFrom ? { openFrom: from || null } : {}),
    ...((to || null) !== saved.openTo ? { openTo: to || null } : {}),
  };
  const changed = Object.keys(patch).length > 0;
  const problem = !name.trim() ? "Your shop needs a name." : days.length === 0 ? "Pick at least one day." : null;

  async function save() {
    if (!changed || problem || busy || locked) return;
    setBusy(true);
    setError(null);
    try {
      const next = await sendJson<ShopDetails>("/api/vendor/shop", "PATCH", patch);
      setSaved(next);
      setDone(true);
      toast("Shop details saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate
      className="flex flex-col gap-8"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <fieldset disabled={locked} className="flex flex-col gap-8 disabled:opacity-70">
        <Section title="Cover photo" help="The first thing people see on the market and your shop page. Without one, we show a drawing.">
          <PhotoUpload target="cover" url={cover} name={saved.businessName} type={saved.vendorType} locked={locked} onChange={setCover} />
        </Section>
        <Section title="Name and kind">
          <TextField label="Business name" value={name} onChange={(e) => edit(setName)(e.target.value)} maxLength={80} large />
          <ChoiceGrid>
            {VENDOR_TYPES.map((t) => (
              <ChoiceButton key={t.id} layout="row" icon={t.icon} tone="primary" selected={type === t.id} onClick={() => edit(setType)(t.id)}>
                {t.label}
              </ChoiceButton>
            ))}
          </ChoiceGrid>
        </Section>
        <Section title="Where you are" help="People nearby find you by area.">
          <AreaPicker areas={areas} value={areaId} onChange={edit(setAreaId)} />
          <LandmarkField value={landmark} onChange={edit(setLandmark)} />
        </Section>
        <Section title="When you're open">
          <DaysPicker value={days} onChange={edit(setDays)} disabled={locked} />
          <div className="grid grid-cols-2 gap-4 sm:max-w-sm">
            <TimeSelect label="Open" value={from} onChange={edit(setFrom)} disabled={locked} />
            <TimeSelect label="Close" value={to} onChange={edit(setTo)} disabled={locked} />
          </div>
        </Section>
      </fieldset>

      {!locked && (
        <div className="sticky bottom-[var(--tabbar)] z-10 -mx-5 mt-4 flex flex-col gap-3 border-t border-line bg-surface px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-12px_24px_-20px_rgba(15,27,51,.35)] lg:-mx-10 lg:px-10">
          <div aria-live="polite" className="flex flex-col gap-3 empty:hidden">
            {problem && <p className="text-sm font-medium text-warn">{problem}</p>}
            {error && (
              <p role="alert" className="flex items-start gap-2 rounded-control bg-danger-tint px-4 py-3 text-sm font-medium text-danger">
                <Icon name="alert" size={18} className="mt-px" />
                {error}
              </p>
            )}
            {done && !changed && (
              <p className="flex items-center gap-2 text-sm font-medium text-ok">
                <Icon name="check" size={18} />
                Saved. People see the new details straight away.
              </p>
            )}
          </div>
          <Button type="submit" size="lg" block icon="check" disabled={!changed || !!problem || busy} className="sm:max-w-xs">
            {busy ? "Saving…" : "Save changes"}
          </Button>
        </div>
      )}
    </form>
  );
}

type Load = { kind: "loading" } | { kind: "error" } | { kind: "ready"; shop: ShopDetails; areas: Area[] };

function Shop({ user }: { user: SessionUser }) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const fetchAll = useCallback(async () => {
    setLoad({ kind: "loading" });
    try {
      const [shop, areas] = await Promise.all([
        fetch("/api/vendor/shop", { cache: "no-store" }).then((r) => readJson<ShopDetails>(r)),
        fetch("/api/areas").then((r) => readJson<Area[]>(r)),
      ]);
      setLoad({ kind: "ready", shop, areas });
    } catch {
      setLoad({ kind: "error" });
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchAll();
  }, [fetchAll]);

  return (
    <div className="flex flex-col gap-8">
      <VendorPageHead title="Shop details" shop={user.vendorName ?? user.displayName} sample={user.isSample} intro="What people see about your shop." />
      {user.isSample && <SampleLocked />}
      {load.kind === "loading" && <LoadingCard label="Loading your shop" />}
      {load.kind === "error" && (
        <StateNotice
          tone="danger"
          icon="offline"
          title="Couldn't load your shop"
          live
          action={<Button variant="secondary" icon="refresh" onClick={() => void fetchAll()}>Try again</Button>}
        >
          Check your connection, then try again.
        </StateNotice>
      )}
      {load.kind === "ready" && <Form shop={load.shop} areas={load.areas} locked={user.isSample} />}
    </div>
  );
}

export function ShopForm() {
  return <RequireSession allow={isReadyVendor}>{(user) => <Shop user={user} />}</RequireSession>;
}
