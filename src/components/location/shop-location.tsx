"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";
import { ErrorLine, errorText } from "@/components/menu-readback";
import { readJson } from "@/components/session";
import { Button } from "@/components/ui/button";
import { ChoiceButton, ChoiceGrid } from "@/components/ui/choice-button";
import { TextField } from "@/components/ui/field";
import { PinMap } from "./map";

/*
  Where is the shop? One question per screen:
  1. "Are you at your shop right now?" Yes uses the phone's location; No
     goes to the map with a place search.
  2. The map: drag the pin or tap to place it. The server tells us the area
     (or why the pin can't be used) and the named places close by.
  3. A landmark from those places (or none) and a line of directions.
  The old area tiles stay as "I can't use the map".
*/

export type Pin = { lat: number; lng: number; fromDevice: boolean };
export type LocationResult = {
  pin: Pin;
  landmark: string | null;
  directions: string | null;
};
export type LocationStage = "ask" | "map" | "landmark";
type Place = {
  name: string;
  label: string;
  lat: number;
  lng: number;
  kind?: string;
  metres?: number;
};
type Nearby = {
  area: { areaId: string; name: string } | null;
  landmarks: Place[];
};

export type LocationFrame = (f: {
  stage: LocationStage;
  title: string;
  help?: ReactNode;
  onBack?: () => void;
  children: ReactNode;
}) => ReactNode;

const metres = (m?: number) =>
  m == null
    ? ""
    : m < 1000
      ? `${Math.round(m)} m`
      : `${(m / 1000).toFixed(1)} km`;

function GEO_ERROR(code: number) {
  return code === 1
    ? "Location is off for this site. You can allow it in your browser's settings, or find your shop on the map instead."
    : "We couldn't get your location just now. Find your shop on the map instead.";
}

/** Search named places in Ilorin (OpenStreetMap, signed in). Shared with the area picker's "not listed" path. */
export function PlaceSearch({
  onPick,
  placeholder = "Search a street, market or school",
  failedText = "Search isn't working right now. Move the pin on the map instead.",
  emptyText = "No places found. Try another name, or move the pin.",
  autoFocus,
}: {
  onPick: (p: Place) => void;
  placeholder?: string;
  failedText?: string;
  emptyText?: string;
  autoFocus?: boolean;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Place[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const text = q.trim();
    if (text.length < 3) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setResults(null);
      return;
    }
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/places/search?q=${encodeURIComponent(text)}`, {
        signal: ctl.signal,
      })
        .then((r) => readJson<Place[]>(r))
        .then((list) => {
          setResults(list);
          setFailed(false);
        })
        .catch((e) => {
          if ((e as Error).name !== "AbortError") setFailed(true);
        });
    }, 300);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [q]);

  return (
    <div className="relative flex flex-col gap-2">
      <label className="relative flex items-center">
        <span className="sr-only">Search for a place in Ilorin</span>
        <Icon
          name="search"
          size={18}
          className="pointer-events-none absolute left-3.5 text-muted"
        />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          autoFocus={autoFocus}
          autoComplete="off"
          className="h-12 w-full rounded-control border border-line-strong bg-surface pr-3 pl-10 text-base placeholder:text-muted/70 focus:border-primary focus:outline-none"
        />
      </label>
      {failed && (
        <p className="text-sm text-muted">{failedText}</p>
      )}
      {results && results.length === 0 && (
        <p className="text-sm text-muted">{emptyText}</p>
      )}
      {results && results.length > 0 && (
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-control border border-line bg-surface">
          {results.map((p) => (
            <li key={`${p.lat},${p.lng},${p.name}`}>
              <button
                type="button"
                onClick={() => {
                  onPick(p);
                  setResults(null);
                  setQ(p.name);
                }}
                className="flex min-h-12 w-full flex-col justify-center px-3.5 py-2 text-left whitespace-normal hover:bg-canvas"
              >
                <span className="text-[15px] font-medium">{p.name}</span>
                {p.label && p.label !== p.name && (
                  <span className="truncate text-[13px] text-muted">
                    {p.label}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ShopLocation({
  frame,
  initial,
  startAt = "ask",
  onSave,
  onCantUseMap,
  saveLabel = "Save my location",
  onFirstBack,
}: {
  frame: LocationFrame;
  initial?: {
    lat: number | null;
    lng: number | null;
    landmark: string | null;
    directions: string | null;
  };
  startAt?: LocationStage;
  onSave: (r: LocationResult) => Promise<void>;
  onCantUseMap?: () => void;
  saveLabel?: string;
  onFirstBack?: () => void;
}) {
  const [stage, setStage] = useState<LocationStage>(startAt);
  const [pin, setPin] = useState<Pin | null>(
    initial?.lat != null && initial?.lng != null
      ? { lat: initial.lat, lng: initial.lng, fromDevice: false }
      : null,
  );
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [nearby, setNearby] = useState<Nearby | null>(null);
  const [nearbyError, setNearbyError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [landmark, setLandmark] = useState<string | null>(
    initial?.landmark ?? null,
  );
  const [directions, setDirections] = useState(initial?.directions ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Ask the server which area the pin is in and what's close by.
  useEffect(() => {
    if (!pin) return;
    const ctl = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChecking(true);
    const t = setTimeout(() => {
      fetch(
        `/api/places/nearby?lat=${pin.lat.toFixed(6)}&lng=${pin.lng.toFixed(6)}`,
        { signal: ctl.signal },
      )
        .then((r) => readJson<Nearby>(r))
        .then((n) => {
          setNearby(n);
          setNearbyError(
            n.area
              ? null
              : "That spot is outside the areas we cover in Ilorin. Move the pin onto your shop.",
          );
        })
        .catch((e) => {
          if ((e as Error).name === "AbortError") return;
          setNearby(null);
          setNearbyError(errorText(e));
        })
        .finally(() => setChecking(false));
    }, 400);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [pin]);

  function locate() {
    if (!("geolocation" in navigator)) {
      setGeoError(GEO_ERROR(2));
      setStage("map");
      return;
    }
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPin({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          fromDevice: true,
        });
        setAccuracy(pos.coords.accuracy);
        setLocating(false);
        setStage("map");
      },
      (err) => {
        setGeoError(GEO_ERROR(err.code));
        setLocating(false);
        setStage("map");
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 },
    );
  }

  const move = (lat: number, lng: number) => {
    setPin({ lat, lng, fromDevice: false });
    setAccuracy(null);
  };

  async function save() {
    if (!pin || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onSave({ pin, landmark, directions: directions.trim() || null });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const cantUse = onCantUseMap && (
    <button
      type="button"
      onClick={onCantUseMap}
      className="inline-flex min-h-11 items-center self-center rounded-control px-3 text-sm font-medium text-muted underline underline-offset-2 hover:text-ink"
    >
      I can&apos;t use the map
    </button>
  );

  if (stage === "ask") {
    return frame({
      stage,
      title: "Are you at your shop right now?",
      help: "We only save your shop's spot, shown to people looking for food near you.",
      onBack: onFirstBack,
      children: (
        <div className="flex flex-col gap-4">
          <ChoiceGrid columns={1}>
            <ChoiceButton
              layout="row"
              icon={locating ? "refresh" : "pin"}
              tone="primary"
              disabled={locating}
              onClick={locate}
            >
              {locating ? "Finding you…" : "Yes, I'm here"}
            </ChoiceButton>
            <ChoiceButton
              layout="row"
              icon="search"
              tone="primary"
              disabled={locating}
              onClick={() => setStage("map")}
            >
              No, find it on the map
            </ChoiceButton>
          </ChoiceGrid>
          {cantUse}
        </div>
      ),
    });
  }

  if (stage === "map") {
    const ready = !!pin && !!nearby?.area && !nearbyError && !checking;
    return frame({
      stage,
      title: pin?.fromDevice
        ? "Is the pin on your shop?"
        : "Put the pin on your shop",
      help: "Drag the pin, or tap the map, until it sits on your shop.",
      onBack: startAt === "ask" ? () => setStage("ask") : onFirstBack,
      children: (
        <div className="flex flex-col gap-4">
          {geoError && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-control bg-warn-tint px-4 py-3 text-sm font-medium text-warn"
            >
              <Icon name="alert" size={18} className="mt-px shrink-0" />
              {geoError}
            </p>
          )}
          <PlaceSearch onPick={(p) => move(p.lat, p.lng)} />
          <div className="h-[240px] overflow-hidden rounded-card border border-line sm:h-80">
            <PinMap
              lat={pin?.lat ?? null}
              lng={pin?.lng ?? null}
              accuracy={accuracy}
              onMove={move}
            />
          </div>
          <p className="flex items-start gap-2 text-[13px] leading-snug text-ink/75">
            <Icon name="info" size={16} className="mt-px shrink-0 text-muted" />
            People looking for food will see this spot on the map. If you cook at home, move the pin to a nearby junction instead.
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p
              aria-live="polite"
              className={cx(
                "text-sm",
                nearbyError ? "font-medium text-danger" : "text-muted",
              )}
            >
              {!pin ? (
                "No pin yet. Tap the map where your shop is."
              ) : checking ? (
                "Checking the area…"
              ) : nearbyError ? (
                nearbyError
              ) : nearby?.area ? (
                <>
                  Area:{" "}
                  <span className="font-medium text-ink">
                    {nearby.area.name}
                  </span>
                </>
              ) : null}
            </p>
            <button
              type="button"
              onClick={locate}
              disabled={locating}
              className="inline-flex h-11 items-center gap-1.5 rounded-control px-2 text-sm font-medium text-primary hover:bg-primary-tint disabled:opacity-50"
            >
              <Icon
                name={locating ? "refresh" : "pin"}
                size={16}
                className={
                  locating ? "animate-spin motion-reduce:animate-none" : ""
                }
              />
              {locating ? "Finding you…" : "Use my location"}
            </button>
          </div>
          <Button
            size="lg"
            block
            iconAfter="arrow-right"
            disabled={!ready}
            onClick={() => setStage("landmark")}
          >
            Looks right
          </Button>
          {cantUse}
        </div>
      ),
    });
  }

  const marks = nearby?.landmarks ?? [];
  return frame({
    stage,
    title: "What's the nearest place people know?",
    help: marks.length
      ? "Tap one, or skip. It helps people find you."
      : "Add a line so people can find you.",
    onBack: () => setStage("map"),
    children: (
      <div className="flex flex-col gap-5">
        {marks.length > 0 && (
          <fieldset className="flex flex-col gap-2">
            <legend className="sr-only">Nearby places</legend>
            <div className="flex flex-wrap gap-2">
              {marks.map((m) => {
                const on = landmark === m.name;
                return (
                  <button
                    key={`${m.name}-${m.lat}`}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setLandmark(on ? null : m.name)}
                    className={cx(
                      "inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full border lg:min-h-10 px-3.5 py-1.5 text-left text-sm whitespace-normal",
                      on
                        ? "border-primary bg-primary-tint text-primary"
                        : "border-line-strong bg-surface hover:border-primary",
                    )}
                  >
                    {on && <Icon name="check" size={14} className="shrink-0" />}
                    <span className="font-medium">{m.name}</span>
                    {m.metres != null && (
                      <span className={on ? "text-primary/75" : "text-muted"}>
                        · {metres(m.metres)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}
        <TextField
          label="How should people find you? (optional)"
          hint={`${directions.length} of 200`}
          value={directions}
          onChange={(e) => setDirections(e.target.value.slice(0, 200))}
          maxLength={200}
          placeholder="Blue gate, opposite First Bank"
        />
        <ErrorLine text={error} />
        <Button loading={busy} size="lg" block icon="check" onClick={() => void save()}>
          {saveLabel}
        </Button>
      </div>
    ),
  });
}
