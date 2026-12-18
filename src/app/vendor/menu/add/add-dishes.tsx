"use client";

import { toast } from "@/components/toast";
import { useEffect, useRef, useState } from "react";
import type { AvoidTag, IntakeConfirm, IntakeReadBack, SessionUser } from "@/lib/contract";
import { AgentNote } from "@/components/agent-note";
import { Icon } from "@/components/icons";
import { ErrorLine, ItemRow, Reading, errorText, toIntakeItem, type EditableItem } from "@/components/menu-readback";
import { RequireSession } from "@/components/require-session";
import { isReadyVendor, postJson } from "@/components/session";
import { Button, ButtonLink } from "@/components/ui/button";
import { ChoiceButton, ChoiceGrid } from "@/components/ui/choice-button";
import { TextArea } from "@/components/ui/field";
import { AllergenNote, StateNotice } from "@/components/ui/notice";
import { SampleLocked } from "@/components/vendor-page";

/*
  Add dishes after setup: type them the way you'd say them, the agent reads
  them back, the vendor fixes or removes lines, answers any Yes/No food
  questions, then saves. Nothing is saved until "Add to my menu".
*/

type Screen = "type" | "reading" | "offline" | "readback" | "question" | "done";
type AddResult = { added: number; skipped: number };

function Add({ user }: { user: SessionUser }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [screen, setScreen] = useState<Screen>("type");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [readBack, setReadBack] = useState<IntakeReadBack | null>(null);
  const [items, setItems] = useState<EditableItem[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [result, setResult] = useState<AddResult | null>(null);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [screen, qIndex]);

  const key = (i: number, tag: AvoidTag) => `${i}:${tag}`;
  const questions = (readBack?.questions ?? []).filter((q) => items[q.itemIndex] && !items[q.itemIndex].removed);
  const kept = items.filter((i) => !i.removed);

  function go(s: Screen) {
    setError(null);
    setScreen(s);
  }

  async function read() {
    if (!text.trim() || busy) return;
    setBusy(true);
    setError(null);
    setScreen("reading");
    try {
      const rb = await postJson<IntakeReadBack>("/api/intake/menu", { text: text.trim() });
      if (rb.status === "offline") return setScreen("offline");
      setReadBack(rb);
      setItems(rb.items.map((i) => ({ ...i, removed: false })));
      setAnswers({});
      setQIndex(0);
      setScreen("readback");
    } catch (err) {
      setError(errorText(err));
      setScreen("type");
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const newIndex = new Map<number, number>();
      items.forEach((it, i) => {
        if (!it.removed) newIndex.set(i, newIndex.size);
      });
      const body: IntakeConfirm = {
        items: kept.map(toIntakeItem),
        answers: questions
          .filter((q) => key(q.itemIndex, q.tag) in answers)
          .map((q) => ({ itemIndex: newIndex.get(q.itemIndex)!, tag: q.tag, yes: answers[key(q.itemIndex, q.tag)] })),
      };
      const added = await postJson<AddResult>("/api/vendor/menu/add", body);
      setResult(added);
      toast("Dishes added to your menu.");
      go("done");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const heading = (t: string) => (
    <h1 ref={headingRef} tabIndex={-1} className="w-full text-[28px] leading-[1.15] font-medium text-pretty focus:outline-none">
      {t}
    </h1>
  );
  const back = (to: () => void) => (
    <button
      type="button"
      onClick={to}
      className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-control px-3 -ml-3 text-sm font-medium text-primary hover:bg-primary-tint"
    >
      <Icon name="arrow-left" size={18} />
      Back
    </button>
  );

  if (user.isSample) {
    return (
      <div className="flex flex-col gap-6">
        {heading("Add dishes")}
        <SampleLocked />
        <ButtonLink href="/vendor/menu" variant="secondary" icon="arrow-left" className="self-start">
          Back to your menu
        </ButtonLink>
      </div>
    );
  }

  switch (screen) {
    case "type":
      return (
        <section className="flex flex-col gap-8">
          <ButtonLink href="/vendor/menu" variant="ghost" icon="arrow-left" className="-ml-3 self-start">
            Your menu
          </ButtonLink>
          <div className="flex flex-col gap-3">
            {heading("Type the new dishes the way you'd say them")}
            <p className="text-base leading-relaxed text-muted">Each dish and its price. English or Pidgin is fine.</p>
          </div>
          <form noValidate
            className="flex flex-col gap-6"
            onSubmit={(e) => {
              e.preventDefault();
              void read();
            }}
          >
            <TextArea
              label="New dishes"
              rows={5}
              placeholder="fried rice 1200, plantain 400, zobo 300"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={2000}
              large
            />
            <ErrorLine text={error} />
            <Button type="submit" size="lg" block icon="spark" disabled={!text.trim() || busy}>
              Read it back to me
            </Button>
          </form>
        </section>
      );

    case "reading":
      return (
        <section className="flex flex-col gap-8">
          {heading("One moment")}
          <Reading />
        </section>
      );

    case "offline":
      return (
        <section className="flex flex-col gap-6">
          {heading("Please try again soon")}
          <StateNotice
            tone="danger"
            icon="offline"
            title="The menu reader is offline"
            live
            action={<Button variant="secondary" icon="refresh" onClick={() => void read()}>Try again</Button>}
          >
            The menu reader is offline right now. Please try again in a little while. Nothing has been added.
          </StateNotice>
          <Button variant="ghost" block onClick={() => go("type")}>
            Change what I typed
          </Button>
        </section>
      );

    case "readback":
      return (
        <section className="flex flex-col gap-8">
          {back(() => go("type"))}
          {heading("Here is what I read")}
          {readBack?.sayBack && <AgentNote>{readBack.sayBack}</AgentNote>}
          {readBack && readBack.unclear.length > 0 && (
            <p className="flex items-start gap-2 rounded-card bg-warn-tint p-5 font-medium text-warn">
              <Icon name="alert" size={18} className="mt-0.5" />
              I couldn&apos;t read: {readBack.unclear.map((u) => `“${u}”`).join(", ")}
            </p>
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
            <p className="text-muted">I didn&apos;t find any dishes with prices.</p>
          )}
          <AllergenNote />
          <ErrorLine text={error} />
          <div className="flex flex-col gap-3">
            {questions.length > 0 ? (
              <Button size="lg" block iconAfter="arrow-right" disabled={kept.length === 0} onClick={() => go("question")}>
                Next
              </Button>
            ) : (
              <Button size="lg" block icon="check" disabled={kept.length === 0 || busy} onClick={() => void save()}>
                {busy ? "Adding…" : `Add ${kept.length} to my menu`}
              </Button>
            )}
            <Button variant="ghost" size="lg" block icon="pencil" disabled={busy} onClick={() => go("type")}>
              Type it again
            </Button>
          </div>
        </section>
      );

    case "question": {
      const q = questions[qIndex];
      if (!q) return null;
      const last = qIndex + 1 >= questions.length;
      const answer = (yes: boolean) => {
        const next = { ...answers, [key(q.itemIndex, q.tag)]: yes };
        setAnswers(next);
        if (!last) setQIndex(qIndex + 1);
      };
      const answered = key(q.itemIndex, q.tag) in answers;
      return (
        <section className="flex flex-col gap-8">
          {back(() => (qIndex > 0 ? setQIndex(qIndex - 1) : go("readback")))}
          <div className="flex flex-col gap-3">
            {heading(q.question)}
            <p className="text-base text-muted">
              Question {qIndex + 1} of {questions.length}. People who avoid some foods need to know.
            </p>
          </div>
          <ChoiceGrid>
            <ChoiceButton icon="check" tone="ok" selected={answers[key(q.itemIndex, q.tag)] === true} onClick={() => answer(true)}>
              Yes
            </ChoiceButton>
            <ChoiceButton icon="x" tone="danger" selected={answers[key(q.itemIndex, q.tag)] === false} onClick={() => answer(false)}>
              No
            </ChoiceButton>
          </ChoiceGrid>
          {last && answered && (
            <>
              <ErrorLine text={error} />
              <Button size="lg" block icon="check" disabled={busy} onClick={() => void save()}>
                {busy ? "Adding…" : `Add ${kept.length} to my menu`}
              </Button>
            </>
          )}
        </section>
      );
    }

    case "done":
      return (
        <section className="flex flex-col items-center gap-6 rounded-card border border-line bg-surface px-6 py-10 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-ok-tint text-ok">
            <Icon name="check" size={32} />
          </span>
          <div className="flex flex-col gap-2">
            {heading(result && result.added > 0 ? `Added ${result.added} ${result.added === 1 ? "dish" : "dishes"}` : "Nothing new to add")}
            {result && result.skipped > 0 && (
              <p className="text-base text-muted">
                {result.skipped} {result.skipped === 1 ? "was" : "were"} already on your menu.
              </p>
            )}
            {result && result.added > 0 && <p className="text-base text-muted">People near you can see them now.</p>}
          </div>
          <ButtonLink href="/vendor/menu" size="lg" block iconAfter="arrow-right">
            See my menu
          </ButtonLink>
        </section>
      );
  }
}

export function AddDishes() {
  return <RequireSession allow={isReadyVendor}>{(user) => <Add user={user} />}</RequireSession>;
}
