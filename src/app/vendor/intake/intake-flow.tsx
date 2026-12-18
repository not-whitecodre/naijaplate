"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Area, AvoidTag, IntakeItem, IntakeReadBack, IntakeState, SessionUser, VendorType } from "@/lib/contract";
import { AgentNote } from "@/components/agent-note";
import { cx } from "@/components/cx";
import { FoodGroupTags } from "@/components/food-groups";
import { Icon, type IconName } from "@/components/icons";
import { RequireSession } from "@/components/require-session";
import { readJson } from "@/components/session";
import { StepCount } from "@/components/vendor-flow";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChoiceButton, ChoiceGrid } from "@/components/ui/choice-button";
import { TextArea, TextField } from "@/components/ui/field";
import { AllergenNote, StateNotice } from "@/components/ui/notice";
import { Price } from "@/components/ui/price";
import { LoadingCard } from "@/components/ui/skeleton";
import { LIVE, intakeApi } from "@/mocks/api";

/*
  Vendor intake: one question per screen, big buttons, plain words.
  Nothing from the agent is saved until the vendor taps "Yes, save my menu".
*/

type Screen =
  | "loading"
  | "error"
  | "name"
  | "area"
  | "landmark"
  | "type"
  | "days"
  | "hours"
  | "menu"
  | "reading"
  | "offline"
  | "readback"
  | "question"
  | "check"
  | "done";

const STEP_OF: Partial<Record<Screen, number>> = {
  name: 1,
  area: 2,
  landmark: 2,
  type: 3,
  days: 3,
  hours: 3,
  menu: 4,
  reading: 4,
  offline: 4,
  readback: 4,
  question: 4,
  check: 4,
};

const RESUME: Record<IntakeState["step"], Screen> = {
  start: "name",
  location: "area",
  details: "type",
  menu: "menu",
  done: "done",
};

const TYPES: { id: VendorType; label: string; icon: IconName }[] = [
  { id: "canteen", label: "Canteen", icon: "store" },
  { id: "street kitchen", label: "Street kitchen", icon: "snack" },
  { id: "grill stand", label: "Grill stand", icon: "sun" },
  { id: "fruit stall", label: "Fruit stall", icon: "list" },
  { id: "other", label: "Something else", icon: "plus" },
];

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

type EditableItem = IntakeItem & { removed: boolean };

function toIntakeItem(item: EditableItem): IntakeItem {
  const copy: Partial<EditableItem> = { ...item };
  delete copy.removed;
  return copy as IntakeItem;
}

function errorText(err: unknown) {
  return err instanceof Error ? err.message : "That didn't go through. Check your connection and try again.";
}

/** One screen: the question as the page heading, then its answer area. */
function Ask({
  step,
  question,
  help,
  headingRef,
  onBack,
  children,
}: {
  step?: number;
  question: ReactNode;
  help?: ReactNode;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onBack?: () => void;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-8">
      <div className="flex min-h-11 items-center justify-between gap-3">
        {step ? <StepCount step={step} total={4} /> : <span />}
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
        <h1 ref={headingRef} tabIndex={-1} className="text-[28px] leading-[1.15] font-medium focus:outline-none">
          {question}
        </h1>
        {help && <div className="text-base leading-relaxed text-muted">{help}</div>}
      </div>
      {children}
    </section>
  );
}

function ErrorLine({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-control bg-danger-tint px-4 py-3 text-sm font-medium text-danger">
      <Icon name="alert" size={18} className="mt-px" />
      {text}
    </p>
  );
}

function Reading() {
  return (
    <div role="status" className="flex flex-col items-center gap-5 rounded-card border border-agent-line bg-agent-tint px-6 py-10 text-center">
      <span className="flex gap-2" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-2.5 animate-pulse rounded-full bg-agent motion-reduce:animate-none" style={{ animationDelay: `${i * 200}ms` }} />
        ))}
      </span>
      <div className="flex flex-col gap-2">
        <p className="font-display text-xl font-medium text-agent">Reading your menu…</p>
        <p className="text-[15px] text-ink/75">This takes a few seconds.</p>
      </div>
    </div>
  );
}

/** A read-back line the vendor can fix or remove. */
function ItemRow({
  item,
  onChange,
  onRemove,
  onRestore,
}: {
  item: EditableItem;
  onChange: (patch: { displayName: string; priceNgn: number }) => void;
  onRemove: () => void;
  onRestore: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(item.displayName);
  const [price, setPrice] = useState(String(item.priceNgn));
  const priceNum = Number(price.replace(/[^\d]/g, ""));
  const valid = name.trim().length > 0 && priceNum > 0 && priceNum <= 1_000_000;

  if (item.removed) {
    return (
      <li className="flex items-center justify-between gap-3 p-5">
        <span className="text-muted line-through">{item.displayName}</span>
        <Button variant="ghost" onClick={onRestore}>
          Undo
        </Button>
      </li>
    );
  }

  if (editing) {
    return (
      <li className="flex flex-col gap-4 bg-primary-tint/40 p-5">
        <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
        <TextField
          label="Price"
          prefix="₦"
          inputMode="numeric"
          value={price}
          onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))}
          error={price && !valid && name.trim() ? "Enter a price in naira." : undefined}
        />
        <div className="flex gap-3">
          <Button
            icon="check"
            disabled={!valid}
            onClick={() => {
              onChange({ displayName: name.trim(), priceNgn: priceNum });
              setEditing(false);
            }}
          >
            Done
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setName(item.displayName);
              setPrice(String(item.priceNgn));
              setEditing(false);
            }}
          >
            Cancel
          </Button>
        </div>
      </li>
    );
  }

  return (
    <li className="flex flex-col gap-3 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-lg leading-tight font-medium">{item.displayName}</p>
          {item.portion && <p className="text-sm text-muted">{item.portion}</p>}
        </div>
        <Price amount={item.priceNgn} className="text-lg" />
      </div>
      <FoodGroupTags groups={item.groups} />
      {item.dishId === null && (
        <Badge tone="agent" icon="spark" className="self-start">
          Tagged by the agent
        </Badge>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-sm font-medium text-primary hover:bg-primary-tint"
        >
          <Icon name="pencil" size={16} />
          Change<span className="sr-only"> {item.displayName}</span>
        </button>
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-sm font-medium text-danger hover:bg-danger-tint"
        >
          <Icon name="x" size={16} />
          Remove<span className="sr-only"> {item.displayName}</span>
        </button>
      </div>
    </li>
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
  const [days, setDays] = useState<string[]>(DAYS.slice(0, 6));
  const [openFrom, setOpenFrom] = useState("07:00");
  const [openTo, setOpenTo] = useState("20:00");
  const [menuText, setMenuText] = useState("");
  const [readBack, setReadBack] = useState<IntakeReadBack | null>(null);
  const [items, setItems] = useState<EditableItem[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});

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
  }, [screen, qIndex]);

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

  // Questions only for lines still on the menu.
  const questions = (readBack?.questions ?? []).filter((q) => items[q.itemIndex] && !items[q.itemIndex].removed);
  const kept = items.filter((i) => !i.removed);
  const key = (itemIndex: number, tag: AvoidTag) => `${itemIndex}:${tag}`;

  async function readMenu() {
    const text = menuText.trim();
    if (!text || busy) return;
    setBusy(true);
    setError(null);
    setScreen("reading");
    try {
      const rb = await intakeApi.menu(text);
      if (rb.status === "offline") {
        setScreen("offline");
        return;
      }
      setReadBack(rb);
      setItems(rb.items.map((i) => ({ ...i, removed: false })));
      setAnswers({});
      setQIndex(0);
      setScreen("readback");
    } catch (err) {
      setError(errorText(err));
      setScreen("menu");
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      // Re-index answers onto the kept lines only.
      const newIndex = new Map<number, number>();
      items.forEach((it, i) => {
        if (!it.removed) newIndex.set(i, newIndex.size);
      });
      const state = await intakeApi.confirm({
        items: kept.map(toIntakeItem),
        answers: questions
          .filter((q) => key(q.itemIndex, q.tag) in answers)
          .map((q) => ({ itemIndex: newIndex.get(q.itemIndex)!, tag: q.tag, yes: answers[key(q.itemIndex, q.tag)] })),
      });
      if (state.step === "done") go("done");
    } catch (err) {
      // Saved already (for example a double tap that both reached the server).
      if ((err as { status?: number }).status === 409 && /already saved/i.test(errorText(err))) go("done");
      else setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const step = STEP_OF[screen];

  switch (screen) {
    case "loading":
      return <LoadingCard label="Loading" />;

    case "error":
      return (
        <StateNotice
          tone="danger"
          icon="offline"
          title="Couldn't load your setup"
          live
          action={<Button variant="secondary" icon="refresh" onClick={() => void resume()}>Try again</Button>}
        >
          Check your connection, then try again.
        </StateNotice>
      );

    case "name":
      return (
        <Ask step={step} question="What is your business called?" help="The name people know you by." headingRef={headingRef}>
          <form
            className="flex flex-col gap-6"
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                await intakeApi.start(name.trim());
                go("area");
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
            <Button type="submit" size="lg" block iconAfter="arrow-right" disabled={!name.trim() || busy}>
              {busy ? "Saving…" : "Next"}
            </Button>
          </form>
        </Ask>
      );

    case "area":
      return (
        <Ask step={step} question="Where is your shop?" headingRef={headingRef} onBack={() => go("name")}>
          <ChoiceGrid>
            {(areas ?? []).map((a) => (
              <ChoiceButton key={a.areaId} icon="landmark" tone="primary" selected={areaId === a.areaId} onClick={() => { setAreaId(a.areaId); go("landmark"); }}>
                {a.name}
              </ChoiceButton>
            ))}
          </ChoiceGrid>
        </Ask>
      );

    case "landmark": {
      const send = (lm: string | null) =>
        void run(async () => {
          if (!areaId) return;
          await intakeApi.location(areaId, lm);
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
              <Button type="submit" size="lg" block iconAfter="arrow-right" disabled={!landmark.trim() || busy}>
                {busy ? "Saving…" : "Next"}
              </Button>
              <Button variant="ghost" size="lg" block disabled={busy} onClick={() => { setLandmark(""); send(null); }}>
                Skip
              </Button>
            </div>
          </form>
        </Ask>
      );
    }

    case "type":
      return (
        <Ask step={step} question="What do you sell from?" headingRef={headingRef} onBack={() => go("landmark")}>
          <ChoiceGrid columns={1}>
            {TYPES.map((t) => (
              <ChoiceButton key={t.id} layout="row" icon={t.icon} tone="primary" selected={vendorType === t.id} onClick={() => { setVendorType(t.id); go("days"); }}>
                {t.label}
              </ChoiceButton>
            ))}
          </ChoiceGrid>
        </Ask>
      );

    case "days":
      return (
        <Ask step={step} question="Which days are you open?" help="Tap a day to change it." headingRef={headingRef} onBack={() => go("type")}>
          <div role="group" aria-label="Open days" className="grid grid-cols-4 gap-3">
            {DAYS.map((d) => {
              const on = days.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setDays(on ? days.filter((x) => x !== d) : DAYS.filter((x) => x === d || days.includes(x)))}
                  className={cx(
                    "flex min-h-16 flex-col items-center justify-center gap-1 rounded-card border text-base font-medium transition-colors",
                    on ? "border-primary bg-primary-tint text-primary ring-1 ring-primary" : "border-line bg-surface text-muted hover:border-primary",
                  )}
                >
                  {on ? <Icon name="check" size={16} /> : <span className="size-4" aria-hidden />}
                  {d}
                </button>
              );
            })}
          </div>
          <Button size="lg" block iconAfter="arrow-right" disabled={days.length === 0} onClick={() => go("hours")}>
            Next
          </Button>
        </Ask>
      );

    case "hours":
      return (
        <Ask step={step} question="What time do you open and close?" headingRef={headingRef} onBack={() => go("days")}>
          <form
            className="flex flex-col gap-6"
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                if (!vendorType) return;
                await intakeApi.details({ vendorType, openDays: days, openFrom, openTo });
                go("menu");
              });
            }}
          >
            <div className="grid grid-cols-2 gap-4">
              <TextField label="Open" type="time" value={openFrom} onChange={(e) => setOpenFrom(e.target.value)} required large className="tabular-nums" />
              <TextField label="Close" type="time" value={openTo} onChange={(e) => setOpenTo(e.target.value)} required large className="tabular-nums" />
            </div>
            <ErrorLine text={error} />
            <Button type="submit" size="lg" block iconAfter="arrow-right" disabled={!openFrom || !openTo || busy}>
              {busy ? "Saving…" : "Next"}
            </Button>
          </form>
        </Ask>
      );

    case "menu":
      return (
        <Ask
          step={step}
          question="Type your menu the way you'd say it"
          help="Each dish and its price. English or Pidgin is fine."
          headingRef={headingRef}
          onBack={() => go("hours")}
        >
          <form
            className="flex flex-col gap-6"
            onSubmit={(e) => {
              e.preventDefault();
              void readMenu();
            }}
          >
            <TextArea
              label="Your menu"
              rows={6}
              placeholder="jollof rice 1000, beans 700, dodo 400, moi moi 500"
              value={menuText}
              onChange={(e) => setMenuText(e.target.value)}
              maxLength={2000}
              large
            />
            <ErrorLine text={error} />
            <Button type="submit" size="lg" block icon="spark" disabled={!menuText.trim() || busy}>
              Read it back to me
            </Button>
          </form>
        </Ask>
      );

    case "reading":
      return (
        <Ask step={step} question="One moment" headingRef={headingRef}>
          <Reading />
        </Ask>
      );

    case "offline":
      return (
        <Ask step={step} question="Please try again soon" headingRef={headingRef}>
          <StateNotice
            tone="danger"
            icon="offline"
            title="The menu reader is offline"
            live
            action={<Button variant="secondary" icon="refresh" onClick={() => void readMenu()}>Try again</Button>}
          >
            The menu reader is offline right now. Please try again in a little while. Your menu has not been saved.
          </StateNotice>
          <Button variant="ghost" block onClick={() => go("menu")}>
            Change what I typed
          </Button>
        </Ask>
      );

    case "readback":
      return (
        <Ask step={step} question="Here is what I read" headingRef={headingRef} onBack={() => go("menu")}>
          {readBack?.sayBack && <AgentNote>{readBack.sayBack}</AgentNote>}
          {readBack && readBack.unclear.length > 0 && (
            <div className="flex flex-col gap-3 rounded-card bg-warn-tint p-5 text-warn">
              <p className="flex items-start gap-2 font-medium">
                <Icon name="alert" size={18} className="mt-0.5" />
                I couldn&apos;t read: {readBack.unclear.map((u) => `“${u}”`).join(", ")}
              </p>
              <Button variant="secondary" icon="pencil" onClick={() => go("menu")} className="self-start">
                Type it again
              </Button>
            </div>
          )}
          {items.length > 0 ? (
            <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface">
              {items.map((it, i) => (
                <ItemRow
                  key={`${i}-${it.displayName}`}
                  item={it}
                  onChange={(patch) => setItems(items.map((x, j) => (j === i ? { ...x, ...patch } : x)))}
                  onRemove={() => setItems(items.map((x, j) => (j === i ? { ...x, removed: true } : x)))}
                  onRestore={() => setItems(items.map((x, j) => (j === i ? { ...x, removed: false } : x)))}
                />
              ))}
            </ul>
          ) : (
            <p className="text-base text-muted">I didn&apos;t find any dishes with prices.</p>
          )}
          <div className="flex flex-col gap-3">
            <Button size="lg" block iconAfter="arrow-right" disabled={kept.length === 0} onClick={() => go(questions.length ? "question" : "check")}>
              Next
            </Button>
            <Button variant="ghost" size="lg" block icon="pencil" onClick={() => go("menu")}>
              Type it again
            </Button>
          </div>
        </Ask>
      );

    case "question": {
      const q = questions[qIndex];
      if (!q) return null;
      const answer = (yes: boolean) => {
        setAnswers({ ...answers, [key(q.itemIndex, q.tag)]: yes });
        if (qIndex + 1 < questions.length) setQIndex(qIndex + 1);
        else go("check");
      };
      return (
        <Ask
          step={step}
          question={q.question}
          help={`Question ${qIndex + 1} of ${questions.length}. People who avoid some foods need to know.`}
          headingRef={headingRef}
          onBack={() => (qIndex > 0 ? setQIndex(qIndex - 1) : go("readback"))}
        >
          <ChoiceGrid>
            <ChoiceButton icon="check" tone="ok" selected={answers[key(q.itemIndex, q.tag)] === true} onClick={() => answer(true)}>
              Yes
            </ChoiceButton>
            <ChoiceButton icon="x" tone="danger" selected={answers[key(q.itemIndex, q.tag)] === false} onClick={() => answer(false)}>
              No
            </ChoiceButton>
          </ChoiceGrid>
        </Ask>
      );
    }

    case "check":
      return (
        <Ask
          step={step}
          question="Is this right?"
          headingRef={headingRef}
          onBack={() => {
            if (questions.length) {
              setQIndex(questions.length - 1);
              go("question");
            } else go("readback");
          }}
        >
          <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface">
            {kept.map((it, i) => (
              <li key={`${i}-${it.displayName}`} className="flex items-baseline justify-between gap-3 px-5 py-4">
                <span className="min-w-0">
                  <span className="font-medium">{it.displayName}</span>
                  {it.portion && <span className="text-sm text-muted"> · {it.portion}</span>}
                </span>
                <Price amount={it.priceNgn} />
              </li>
            ))}
          </ul>
          <AllergenNote />
          <ErrorLine text={error} />
          <div className="flex flex-col gap-3">
            <Button size="lg" block icon="check" disabled={busy || kept.length === 0} onClick={() => void save()}>
              {busy ? "Saving…" : "Yes, save my menu"}
            </Button>
            <Button variant="ghost" size="lg" block icon="pencil" disabled={busy} onClick={() => go("menu")}>
              Type it again
            </Button>
          </div>
        </Ask>
      );

    case "done":
      return (
        <section className="flex flex-col items-center gap-6 rounded-card border border-line bg-surface px-6 py-10 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-ok-tint text-ok">
            <Icon name="check" size={32} />
          </span>
          <div className="flex flex-col gap-2">
            <h1 ref={headingRef} tabIndex={-1} className="text-[28px] leading-tight font-medium focus:outline-none">
              Your menu is live
            </h1>
            <p className="text-base text-muted">People near you can see it now.</p>
          </div>
          <Button size="lg" block iconAfter="arrow-right" onClick={() => router.push("/vendor")}>
            Go to my questions
          </Button>
          {!user.isSample && <p className="text-sm text-muted">Each day I&apos;ll ask you quick questions, like whether a dish is still available.</p>}
        </section>
      );
  }
}

export function IntakeFlow() {
  return (
    <RequireSession
      allow={(u) =>
        // While intake is mocked, any signed-in person can walk it for testing.
        !LIVE.intake || (u.role === "vendor" && u.needsOnboarding)
      }
    >
      {(user) => <Flow user={user} />}
    </RequireSession>
  );
}
