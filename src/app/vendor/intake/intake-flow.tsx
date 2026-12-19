"use client";

import {
  MenuBuilder,
  StepHeading,
  type BuilderStage,
} from "@/components/menu-builder/menu-builder";
import { AreaPicker } from "@/components/eater-fields";
import { TimeSelect } from "@/components/ui/select";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import type {
  Area,
  IntakeState,
  SessionUser,
  VendorType,
} from "@/lib/contract";
import { Icon } from "@/components/icons";
import { RequireSession } from "@/components/require-session";
import { postJson, readJson } from "@/components/session";
import { ShopLocation } from "@/components/location/shop-location";
import {
  DAYS,
  DaysPicker,
  StepCount,
  VENDOR_TYPES as TYPES,
  OtherTypeField,
  otherTypeError,
} from "@/components/vendor-flow";
import { ErrorLine, errorText } from "@/components/menu-readback";
import { Button } from "@/components/ui/button";
import { ChoiceButton, ChoiceGrid } from "@/components/ui/choice-button";
import { TextField } from "@/components/ui/field";
import { StateNotice } from "@/components/ui/notice";
import { StepSkeleton } from "@/components/ui/skeleton";
import { LIVE, intakeApi } from "@/mocks/api";

/*
  Vendor intake: one question per screen, big buttons, plain words.
  Nothing from the agent is saved until the vendor taps "Yes, save my menu".
*/

type Screen =
  | "loading"
  | "error"
  | "name"
  | "where"
  | "area"
  | "landmark"
  | "type"
  | "days"
  | "hours"
  | "menu"
  | "done";

/** Four named sections; within one, the bar fills a little more on every Next. */
type Progress = { n: number; label: string; part: number };
const STEP_OF: Partial<Record<Screen, Progress>> = {
  name: { n: 1, label: "Name", part: 1 },
  where: { n: 2, label: "Location", part: 0.33 },
  area: { n: 2, label: "Location", part: 0.5 },
  landmark: { n: 2, label: "Location", part: 1 },
  type: { n: 3, label: "Opening", part: 1 / 3 },
  days: { n: 3, label: "Opening", part: 2 / 3 },
  hours: { n: 3, label: "Opening", part: 1 },
  menu: { n: 4, label: "Menu", part: 0.25 },
};

/** Inside the menu step, the bar fills as the dishes go from cards to checked to saved. */
const MENU_PART: Record<BuilderStage, number> = {
  cards: 0.25,
  paste: 0.25,
  reading: 0.45,
  offline: 0.45,
  review: 0.65,
  question: 0.85,
  saving: 1,
};

const RESUME: Record<IntakeState["step"], Screen> = {
  start: "name",
  location: "where",
  details: "type",
  menu: "menu",
  done: "done",
};

/** One screen: the question as the page heading, then its answer area. */
function Ask({
  step,
  question,
  help,
  headingRef,
  onBack,
  children,
}: {
  step?: Progress;
  question: ReactNode;
  help?: ReactNode;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onBack?: () => void;
  children: ReactNode;
}) {
  return (
    <section
      key={typeof question === "string" ? question : undefined}
      className="np-step flex flex-col gap-8"
    >
      <div className="flex min-h-11 items-center justify-between gap-3">
        {step ? (
          <StepCount
            step={step.n}
            total={4}
            label={step.label}
            part={step.part}
          />
        ) : (
          <span />
        )}
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-sm font-medium text-primary hover:bg-primary-tint"
          >
            <Icon name="arrow-left" size={18} />
            Back
          </button>
        )}
      </div>
      <div className="flex flex-col gap-3">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="w-full text-[28px] leading-[1.15] font-medium lg:text-[34px] text-pretty focus:outline-none"
        >
          {question}
        </h1>
        {help && (
          <div className="text-base leading-relaxed text-muted">{help}</div>
        )}
      </div>
      {children}
    </section>
  );
}

function Flow({ user }: { user: SessionUser }) {
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [screen, setScreen] = useState<Screen>("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [areas, setAreas] = useState<Area[] | null>(null);
  const [name, setName] = useState("");
  const [areaId, setAreaId] = useState<string | null>(null);
  const [landmark, setLandmark] = useState("");
  const [vendorType, setVendorType] = useState<VendorType | null>(null);
  const [typeOther, setTypeOther] = useState("");
  const [photoFailures, setPhotoFailures] = useState(0);
  const [usedMap, setUsedMap] = useState(true);
  const [days, setDays] = useState<string[]>(DAYS.slice(0, 6));
  const [openFrom, setOpenFrom] = useState("07:00");
  const [openTo, setOpenTo] = useState("20:00");

  const go = useCallback((next: Screen) => {
    setError(null);
    setScreen(next);
  }, []);

  // Focus the new question so screen readers announce it.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [screen]);

  const resume = useCallback(async () => {
    setScreen("loading");
    try {
      const [state, areaList] = await Promise.all([
        intakeApi.get(),
        fetch("/api/areas").then((r) => readJson<Area[]>(r)),
      ]);
      setAreas(areaList);
      setName(state.businessName ?? "");
      setAreaId(state.areaId);
      setLandmark(state.landmark ?? "");
      if (state.vendorType) setVendorType(state.vendorType);
      if (state.vendorTypeOther) setTypeOther(state.vendorTypeOther);
      if (state.openDays.length) setDays(state.openDays);
      if (state.openFrom) setOpenFrom(state.openFrom);
      if (state.openTo) setOpenTo(state.openTo);
      setScreen(RESUME[state.step]);
    } catch {
      setScreen("error");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void resume();
  }, [resume]);

  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const step = STEP_OF[screen];

  switch (screen) {
    case "loading":
      return <StepSkeleton label="Loading your setup" />;

    case "error":
      return (
        <StateNotice
          tone="danger"
          icon="offline"
          title="Couldn't load your setup"
          live
          action={
            <Button
              variant="secondary"
              icon="refresh"
              onClick={() => void resume()}
            >
              Try again
            </Button>
          }
        >
          Check your connection, then try again.
        </StateNotice>
      );

    case "name":
      return (
        <Ask
          step={step}
          question="What is your business called?"
          help="The name people know you by."
          headingRef={headingRef}
        >
          <form
            noValidate
            className="flex flex-col gap-6"
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                await intakeApi.start(name.trim());
                go("where");
              });
            }}
          >
            <TextField
              label="Business name"
              placeholder="Auntie Kemi's Bukka"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              autoComplete="organization"
              large
            />
            <ErrorLine text={error} />
            <Button
              loading={busy}
              type="submit"
              size="lg"
              block
              iconAfter="arrow-right"
              disabled={!name.trim()}
            >
              Next
            </Button>
          </form>
        </Ask>
      );

    case "where":
      return (
        <ShopLocation
          frame={({ stage, title, help, onBack, children }) => (
            <section
              key={title}
              className="np-step flex flex-col gap-8"
              data-wide={stage !== "ask" || undefined}
            >
              <div className="flex min-h-11 items-center justify-between gap-3">
                <StepCount
                  step={2}
                  total={4}
                  label="Location"
                  part={stage === "ask" ? 0.33 : stage === "map" ? 0.66 : 1}
                />
                {onBack && (
                  <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-sm font-medium text-primary hover:bg-primary-tint"
                  >
                    <Icon name="arrow-left" size={18} />
                    Back
                  </button>
                )}
              </div>
              <div className="flex flex-col gap-3">
                <StepHeading title={title} />
                {help && (
                  <div className="text-base leading-relaxed text-muted">
                    {help}
                  </div>
                )}
              </div>
              {children}
            </section>
          )}
          onFirstBack={() => go("name")}
          onCantUseMap={() => go("area")}
          saveLabel="Next"
          onSave={async ({ pin, landmark: lm, directions }) => {
            await postJson<IntakeState>("/api/intake/location", {
              pin,
              ...(lm ? { landmark: lm } : {}),
              ...(directions ? { directions } : {}),
            });
            setUsedMap(true);
            go("type");
          }}
        />
      );

    case "area":
      return (
        <Ask
          step={step}
          question="Which area is your shop in?"
          help="If you can, use the map instead: people find you more easily."
          headingRef={headingRef}
          onBack={() => go("where")}
        >
          <AreaPicker
            areas={areas ?? []}
            value={areaId}
            onChange={(id) => {
              setAreaId(id);
              go("landmark");
            }}
            onPlace={setLandmark}
            collapse={false}
          />
        </Ask>
      );

    case "landmark": {
      const send = (lm: string | null) =>
        void run(async () => {
          if (!areaId) return;
          await intakeApi.location(areaId, lm);
          setUsedMap(false);
          go("type");
        });
      return (
        <Ask
          step={step}
          question="What is the nearest place people know?"
          help="A bank, school, junction, mosque, church or market."
          headingRef={headingRef}
          onBack={() => go("area")}
        >
          <form
            noValidate
            className="flex flex-col gap-6"
            onSubmit={(e) => {
              e.preventDefault();
              send(landmark.trim() || null);
            }}
          >
            <TextField
              label="Nearest place"
              placeholder="Next to the bank at the junction"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              maxLength={120}
              autoComplete="off"
              large
            />
            <ErrorLine text={error} />
            <div className="flex flex-col gap-3">
              <Button
                loading={busy}
                type="submit"
                size="lg"
                block
                iconAfter="arrow-right"
                disabled={!landmark.trim()}
              >
                Next
              </Button>
              <Button
                variant="ghost"
                size="lg"
                block
                disabled={busy}
                onClick={() => {
                  setLandmark("");
                  send(null);
                }}
              >
                Skip
              </Button>
            </div>
          </form>
        </Ask>
      );
    }

    case "type":
      return (
        <Ask
          step={step}
          question="What do you sell from?"
          headingRef={headingRef}
          onBack={() => go(usedMap ? "where" : "landmark")}
        >
          <ChoiceGrid columns={1}>
            {TYPES.map((t) => (
              <ChoiceButton
                key={t.id}
                layout="row"
                icon={t.icon}
                tone="primary"
                selected={vendorType === t.id}
                onClick={() => {
                  setVendorType(t.id);
                  // "Other" stays here for the vendor's own word; the rest move on.
                  if (t.id !== "other") go("days");
                }}
              >
                {t.label}
              </ChoiceButton>
            ))}
          </ChoiceGrid>
          {vendorType === "other" && (
            <>
              <OtherTypeField value={typeOther} onChange={setTypeOther} />
              <Button
                size="lg"
                block
                iconAfter="arrow-right"
                disabled={!!otherTypeError(typeOther)}
                onClick={() => go("days")}
              >
                Next
              </Button>
            </>
          )}
        </Ask>
      );

    case "days":
      return (
        <Ask
          step={step}
          question="Which days are you open?"
          help="Tap a day to change it."
          headingRef={headingRef}
          onBack={() => go("type")}
        >
          <DaysPicker value={days} onChange={setDays} />
          <Button
            size="lg"
            block
            iconAfter="arrow-right"
            disabled={days.length === 0}
            onClick={() => go("hours")}
          >
            Next
          </Button>
        </Ask>
      );

    case "hours":
      return (
        <Ask
          step={step}
          question="What time do you open and close?"
          headingRef={headingRef}
          onBack={() => go("days")}
        >
          <form
            noValidate
            className="flex flex-col gap-6"
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                if (!vendorType) return;
                await intakeApi.details({
                  vendorType,
                  ...(vendorType === "other" ? { vendorTypeOther: typeOther.trim() || null } : {}),
                  openDays: days,
                  openFrom,
                  openTo,
                });
                go("menu");
              });
            }}
          >
            <div className="grid grid-cols-2 gap-4">
              <TimeSelect
                label="Open"
                value={openFrom}
                onChange={setOpenFrom}
              />
              <TimeSelect label="Close" value={openTo} onChange={setOpenTo} />
            </div>
            <ErrorLine text={error} />
            <Button
              loading={busy}
              type="submit"
              size="lg"
              block
              iconAfter="arrow-right"
              disabled={!openFrom || !openTo}
            >
              Next
            </Button>
          </form>
        </Ask>
      );

    case "menu":
      return (
        <MenuBuilder
          frame={({ stage, title, help, onBack, children }) => (
            <section key={title} className="np-step flex flex-col gap-8">
              <div className="flex min-h-11 items-center justify-between gap-3">
                <StepCount
                  step={4}
                  total={4}
                  label="Menu"
                  part={MENU_PART[stage]}
                />
                {onBack && (
                  <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-sm font-medium text-primary hover:bg-primary-tint"
                  >
                    <Icon name="arrow-left" size={18} />
                    Back
                  </button>
                )}
              </div>
              <div className="flex flex-col gap-3">
                <StepHeading title={title} />
                {help && (
                  <div className="text-base leading-relaxed text-muted">
                    {help}
                  </div>
                )}
              </div>
              {children}
            </section>
          )}
          firstTitle="What do you sell?"
          firstHelp="One card per dish. Only the name and price are needed; a photo, description and ingredients help people choose."
          onFirstBack={() => go("hours")}
          saveVerb="Save my menu"
          save={async (body) => {
            try {
              const state = (await intakeApi.confirm(body)) as IntakeState & {
                menuItemIds?: (string | null)[];
              };
              return state.menuItemIds;
            } catch (err) {
              // Saved already (for example a double tap that both reached the server).
              if (
                (err as { status?: number }).status === 409 &&
                /already saved/i.test(errorText(err))
              )
                return undefined;
              throw err;
            }
          }}
          onSaved={({ photoFailures }) => {
            setPhotoFailures(photoFailures);
            go("done");
          }}
        />
      );

    case "done":
      return (
        <section className="flex flex-col items-center gap-6 rounded-card border border-line bg-surface px-6 py-10 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-ok-tint text-ok">
            <Icon name="check" size={32} />
          </span>
          <div className="flex flex-col gap-2">
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="w-full text-[28px] leading-tight font-medium lg:text-[34px] text-pretty focus:outline-none"
            >
              Your menu is live
            </h1>
            <p className="text-base text-muted">
              People near you can see it now.
            </p>
            {photoFailures > 0 && (
              <p className="text-base font-medium text-warn">
                {photoFailures === 1 ? "One photo" : `${photoFailures} photos`}{" "}
                didn&apos;t upload. Add {photoFailures === 1 ? "it" : "them"}{" "}
                from Menu, under Change.
              </p>
            )}
          </div>
          <Button
            size="lg"
            block
            iconAfter="arrow-right"
            onClick={() => router.push("/vendor")}
          >
            Go to my shop
          </Button>
          {!user.isSample && (
            <p className="text-sm text-muted">
              Each day I&apos;ll ask you quick questions, like whether a dish is
              still available.
            </p>
          )}
        </section>
      );
  }
}

export function IntakeFlow() {
  return (
    <RequireSession
      fallback={<StepSkeleton label="Loading your setup" />}
      allow={(u) =>
        // While intake is mocked, any signed-in person can walk it for testing.
        !LIVE.intake || (u.role === "vendor" && u.needsOnboarding)
      }
    >
      {(user) => <Flow user={user} />}
    </RequireSession>
  );
}
