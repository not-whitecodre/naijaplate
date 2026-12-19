"use client";

import { PinMap } from "@/components/location/map";
import { ShopLocation } from "@/components/location/shop-location";
import { TimeSelect } from "@/components/ui/select";
import { toast } from "@/components/toast";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import type {
  Area,
  SessionUser,
  ShopDetails,
  VendorType,
} from "@/lib/contract";
import { AreaPicker, LandmarkField } from "@/components/eater-fields";
import { Icon } from "@/components/icons";
import { RequireSession } from "@/components/require-session";
import { isReadyVendor, readJson, sendJson } from "@/components/session";
import { Button } from "@/components/ui/button";
import { ChoiceButton, ChoiceGrid } from "@/components/ui/choice-button";
import { TextField } from "@/components/ui/field";
import { StateNotice } from "@/components/ui/notice";
import { FormSkeleton, PageSkeleton } from "@/components/ui/skeleton";
import { DaysPicker, OtherTypeField, otherTypeError, VENDOR_TYPES } from "@/components/vendor-flow";
import { SampleLocked, VendorPageHead } from "@/components/vendor-page";
import { PhotoUpload } from "@/components/photo-upload";

function Section({
  title,
  help,
  children,
}: {
  title: string;
  help?: string;
  children: ReactNode;
}) {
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

function Form({
  shop,
  areas,
  locked,
}: {
  shop: ShopDetails;
  areas: Area[];
  locked: boolean;
}) {
  const [name, setName] = useState(shop.businessName);
  const [type, setType] = useState<VendorType>(shop.vendorType);
  const [typeOther, setTypeOther] = useState(shop.vendorTypeOther ?? "");
  const [areaId, setAreaId] = useState(shop.areaId);
  const [landmark, setLandmark] = useState(shop.landmark ?? "");
  const [days, setDays] = useState(shop.openDays);
  const [from, setFrom] = useState(shop.openFrom ?? "");
  const [to, setTo] = useState(shop.openTo ?? "");
  const [saved, setSaved] = useState(shop);
  const [cover, setCover] = useState(shop.coverImageUrl);
  const [moving, setMoving] = useState(false);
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
    ...(name.trim() !== saved.businessName
      ? { businessName: name.trim() }
      : {}),
    ...(type !== saved.vendorType ? { vendorType: type } : {}),
    // Only kept with "other"; the server clears it when another type is picked.
    ...(type === "other" &&
    (type !== saved.vendorType ||
      typeOther.trim().toLowerCase() !== (saved.vendorTypeOther ?? ""))
      ? { vendorTypeOther: typeOther.trim() || null }
      : {}),
    ...(areaId !== saved.areaId ? { areaId } : {}),
    ...((landmark.trim() || null) !== saved.landmark
      ? { landmark: landmark.trim() || null }
      : {}),
    ...(days.join() !== saved.openDays.join() ? { openDays: days } : {}),
    ...((from || null) !== saved.openFrom ? { openFrom: from || null } : {}),
    ...((to || null) !== saved.openTo ? { openTo: to || null } : {}),
  };
  const changed = Object.keys(patch).length > 0;
  const problem = !name.trim()
    ? "Your shop needs a name."
    : type === "other" && otherTypeError(typeOther)
      ? otherTypeError(typeOther)!
    : days.length === 0
      ? "Pick at least one day."
      : null;

  async function save() {
    if (!changed || problem || busy || locked) return;
    setBusy(true);
    setError(null);
    try {
      const next = await sendJson<ShopDetails>(
        "/api/vendor/shop",
        "PATCH",
        patch,
      );
      setSaved(next);
      setDone(true);
      toast("Shop details saved.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "That didn't save. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-8"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <fieldset
        disabled={locked}
        className="flex flex-col gap-8 disabled:opacity-70"
      >
        <Section
          title="Cover photo"
          help="The first thing people see on the market and your shop page. Without one, we show a drawing."
        >
          <PhotoUpload
            target="cover"
            url={cover}
            name={saved.businessName}
            type={saved.vendorType}
            locked={locked}
            onChange={setCover}
          />
        </Section>
        <Section title="Name and kind">
          <TextField
            label="Business name"
            value={name}
            onChange={(e) => edit(setName)(e.target.value)}
            maxLength={80}
            large
          />
          <ChoiceGrid>
            {VENDOR_TYPES.map((t) => (
              <ChoiceButton
                key={t.id}
                layout="row"
                icon={t.icon}
                tone="primary"
                selected={type === t.id}
                onClick={() => edit(setType)(t.id)}
              >
                {t.label}
              </ChoiceButton>
            ))}
          </ChoiceGrid>
          {type === "other" && <OtherTypeField value={typeOther} onChange={edit(setTypeOther)} />}
        </Section>
        <Section
          title="Where you are"
          help="People nearby find you by your pin, the area and a landmark."
        >
          {moving ? (
            <div className="flex flex-col gap-4 rounded-card border border-line bg-surface p-4 sm:p-5">
              <ShopLocation
                startAt="map"
                initial={{
                  lat: saved.lat,
                  lng: saved.lng,
                  landmark: saved.landmark,
                  directions: saved.directions,
                }}
                onFirstBack={() => setMoving(false)}
                saveLabel="Save location"
                frame={({ title, help, onBack, children }) => (
                  <div key={title} className="np-step flex flex-col gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-col gap-1">
                        <h3 className="text-lg font-medium">{title}</h3>
                        {help && <p className="text-sm text-muted">{help}</p>}
                      </div>
                      {onBack && (
                        <button
                          type="button"
                          onClick={onBack}
                          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-control px-2 text-sm font-medium text-primary hover:bg-primary-tint"
                        >
                          <Icon name="arrow-left" size={16} />
                          Back
                        </button>
                      )}
                    </div>
                    {children}
                  </div>
                )}
                onSave={async ({ pin, landmark: lm, directions }) => {
                  const next = await sendJson<ShopDetails>(
                    "/api/vendor/shop",
                    "PATCH",
                    { pin, landmark: lm, directions },
                  );
                  setSaved(next);
                  setLandmark(next.landmark ?? "");
                  setAreaId(next.areaId);
                  setMoving(false);
                  toast("Location saved.");
                }}
              />
              <button
                type="button"
                onClick={() => setMoving(false)}
                className="inline-flex min-h-11 items-center self-start rounded-control px-2 text-sm font-medium text-muted hover:text-ink"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-4 overflow-hidden rounded-card border border-line bg-surface">
              {saved.lat != null && saved.lng != null && (
                <div className="h-40 border-b border-line">
                  <PinMap
                    lat={saved.lat}
                    lng={saved.lng}
                    interactive={false}
                    label="Your shop on the map"
                  />
                </div>
              )}
              <div className="flex flex-col gap-1.5 px-4 pb-4 text-[15px] sm:px-5 sm:pb-5">
                {saved.lat == null && (
                  <p className="pt-4 font-medium sm:pt-5">
                    Your shop isn&apos;t on the map yet.
                  </p>
                )}
                <p>
                  Area: <span className="font-medium">{saved.areaName}</span>
                </p>
                {saved.landmark && (
                  <p className="text-muted">Near {saved.landmark}</p>
                )}
                {saved.directions && (
                  <p className="text-muted">{saved.directions}</p>
                )}
                <p className="mt-1 flex items-start gap-2 text-[13px] leading-snug text-ink/75">
                  <Icon name="info" size={16} className="mt-px shrink-0 text-muted" />
                  People looking for food will see this spot on the map. If you cook at home, move the pin to a nearby junction instead.
                </p>
                <Button
                  variant="secondary"
                  icon="pin"
                  className="mt-2 self-start"
                  onClick={() => setMoving(true)}
                >
                  {saved.lat == null
                    ? "Put my shop on the map"
                    : "Move the pin"}
                </Button>
              </div>
            </div>
          )}
          <details className="group">
            <summary className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
              <Icon
                name="chevron-right"
                size={16}
                className="transition-transform group-open:rotate-90"
              />
              Change the area without the map
            </summary>
            <div className="flex flex-col gap-4 pt-3">
              <AreaPicker
                areas={areas}
                value={areaId}
                onChange={edit(setAreaId)}
                onPlace={edit(setLandmark)}
              />
              <LandmarkField vendor value={landmark} onChange={edit(setLandmark)} />
            </div>
          </details>
        </Section>
        <Section title="When you're open">
          <DaysPicker value={days} onChange={edit(setDays)} disabled={locked} />
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <TimeSelect
              label="Open"
              value={from}
              onChange={edit(setFrom)}
              disabled={locked}
            />
            <TimeSelect
              label="Close"
              value={to}
              onChange={edit(setTo)}
              disabled={locked}
            />
          </div>
        </Section>
      </fieldset>

      {!locked && (
        <div className="sticky bottom-[calc(var(--tabbar)+0.75rem)] z-10 mt-4 mb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col gap-3 rounded-card border border-line bg-surface p-4 shadow-[0_8px_28px_-12px_rgba(15,27,51,.28)] lg:flex-row lg:items-center lg:justify-end lg:[&>button]:w-auto lg:[&>button]:min-w-52 lg:[&>div]:mr-auto">
          <div aria-live="polite" className="flex flex-col gap-3 empty:hidden">
            {problem && (
              <p className="text-sm font-medium text-warn">{problem}</p>
            )}
            {error && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-control bg-danger-tint px-4 py-3 text-sm font-medium text-danger"
              >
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
          <Button
            loading={busy}
            type="submit"
            size="lg"
            block
            disabled={!changed || !!problem}
          >
            Save changes
          </Button>
        </div>
      )}
    </form>
  );
}

type Load =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "ready"; shop: ShopDetails; areas: Area[] };

function Shop({ user }: { user: SessionUser }) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const fetchAll = useCallback(async () => {
    setLoad({ kind: "loading" });
    try {
      const [shop, areas] = await Promise.all([
        fetch("/api/vendor/shop", { cache: "no-store" }).then((r) =>
          readJson<ShopDetails>(r),
        ),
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
      <VendorPageHead
        title="Shop details"
        shop={user.vendorName ?? user.displayName}
        sample={user.isSample}
        intro="What people see about your shop."
      />
      {user.isSample && <SampleLocked />}
      {load.kind === "loading" && <FormSkeleton sections={4} label="Loading your shop" />}
      {load.kind === "error" && (
        <StateNotice
          tone="danger"
          icon="offline"
          title="Couldn't load your shop"
          live
          action={
            <Button
              variant="secondary"
              icon="refresh"
              onClick={() => void fetchAll()}
            >
              Try again
            </Button>
          }
        >
          Check your connection, then try again.
        </StateNotice>
      )}
      {load.kind === "ready" && (
        <Form shop={load.shop} areas={load.areas} locked={user.isSample} />
      )}
    </div>
  );
}

export function ShopForm() {
  return (
    <RequireSession
      allow={isReadyVendor}
      fallback={
        <PageSkeleton label="Loading your shop">
          <FormSkeleton sections={4} label="" />
        </PageSkeleton>
      }
    >
      {(user) => <Shop user={user} />}
    </RequireSession>
  );
}
