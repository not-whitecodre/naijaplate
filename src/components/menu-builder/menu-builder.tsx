"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { AvoidTag, IntakeConfirm, IntakeItem, IntakeReadBack } from "@/lib/contract";
import { AgentNote } from "@/components/agent-note";
import { Icon } from "@/components/icons";
import { ErrorLine, Reading, errorText } from "@/components/menu-readback";
import { uploadPhoto } from "@/components/photo-upload";
import { postJson } from "@/components/session";
import { Button } from "@/components/ui/button";
import { ChoiceButton, ChoiceGrid } from "@/components/ui/choice-button";
import { TextArea } from "@/components/ui/field";
import { AllergenNote, StateNotice } from "@/components/ui/notice";
import { MenuPhotoButton } from "./menu-photo";
import { DishCard, cardProblem, isBlank, newCard, priceOf, type DishCardData } from "./dish-card";

/*
  The menu as a listing: dish cards (photo, name, price, portion,
  description, ingredients). "Check my menu" sends them to the agent, which
  tags each dish and asks Yes/No questions where a dish could hide an
  avoided food. The read-back is the same cards, still editable, plus meal
  times and tags. The vendor's own words are never overwritten.
  Photos are held in the browser and uploaded once each dish has an id.
  Used by vendor setup (step 4) and Menu > Add dishes.
*/

export type BuilderStage = "cards" | "paste" | "reading" | "offline" | "review" | "question" | "saving";

export type Frame = (f: { stage: BuilderStage; title: string; help?: ReactNode; onBack?: () => void; children: ReactNode }) => ReactNode;

const MAX = 20;

export function MenuBuilder({
  frame,
  save,
  onSaved,
  firstTitle,
  firstHelp,
  onFirstBack,
  saveVerb = "Save my menu",
}: {
  frame: Frame;
  /** Saves the confirmed items; returns new menu item ids in the same order (null for a skipped duplicate). */
  save: (body: IntakeConfirm) => Promise<(string | null)[] | undefined>;
  onSaved: (result: { saved: number; photoFailures: number }) => void;
  firstTitle: string;
  firstHelp?: ReactNode;
  onFirstBack?: () => void;
  saveVerb?: string;
}) {
  const [stage, setStage] = useState<BuilderStage>("cards");
  const [cards, setCards] = useState<DishCardData[]>(() => [newCard()]);
  const [showErrors, setShowErrors] = useState(false);
  const [text, setText] = useState("");
  // Text the agent read from a photo: shows a "check it" note above the box until the next read-back.
  const [fromPhoto, setFromPhoto] = useState(false);
  const textBox = useRef<HTMLTextAreaElement>(null);
  function photoText(t: string) {
    setText((prev) => (prev.trim() ? `${prev.trimEnd()}\n${t}` : t));
    setFromPhoto(true);
    setError(null);
    go("paste");
    requestAnimationFrame(() => textBox.current?.focus());
  }
  const [readBack, setReadBack] = useState<IntakeReadBack | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSource, setLastSource] = useState<"cards" | "paste">("cards");

  const key = (i: number, tag: AvoidTag) => `${i}:${tag}`;
  const filled = cards.filter((c) => !isBlank(c));
  const problems = filled.filter((c) => cardProblem(c));
  const kept = cards.filter((c) => !c.removed);
  const questions = (readBack?.questions ?? []).filter((q) => cards[q.itemIndex] && !cards[q.itemIndex].removed);

  // Don't lose typed dishes (and held photos) to a stray tab close or reload.
  const unsaved = stage !== "saving" && (cards.some((c) => !isBlank(c)) || text.trim().length > 0);
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const patch = (k: number, p: Partial<DishCardData>) => setCards((all) => all.map((c) => (c.key === k ? { ...c, ...p } : c)));
  function go(s: BuilderStage) {
    setError(null);
    setStage(s);
  }

  function merge(rb: IntakeReadBack, sent: DishCardData[] | null) {
    const items = rb.items;
    const next =
      sent && items.length === sent.length
        ? sent.map((c, i) => ({ ...c, agent: items[i], mealSlots: items[i].mealSlots, removed: false }))
        : items.map((it, i) => {
            const was = sent?.[i];
            return newCard({
              name: was?.name ?? it.displayName,
              price: was?.price ?? String(it.priceNgn),
              portion: was?.portion ?? it.portion ?? "",
              description: was?.description ?? it.description ?? "",
              ingredients: was?.ingredients ?? it.ingredients ?? [],
              photo: was?.photo ?? null,
              preview: was?.preview ?? null,
              agent: it,
              mealSlots: it.mealSlots,
            });
          });
    setCards(next);
    setReadBack(rb);
    setAnswers({});
    setQIndex(0);
  }

  async function check() {
    setShowErrors(true);
    if (filled.length === 0 || problems.length > 0 || busy) return;
    const sent = filled;
    setBusy(true);
    setError(null);
    setLastSource("cards");
    setStage("reading");
    try {
      const rb = await postJson<IntakeReadBack>("/api/intake/menu", {
        dishes: sent.map((c) => ({
          name: c.name.trim(),
          priceNgn: priceOf(c),
          ...(c.portion.trim() ? { portion: c.portion.trim() } : {}),
          ...(c.description.trim() ? { description: c.description.trim() } : {}),
          ...(c.ingredients.length ? { ingredients: c.ingredients } : {}),
        })),
      });
      if (rb.status === "offline") return setStage("offline");
      merge(rb, sent);
      setStage("review");
    } catch (err) {
      setError(errorText(err));
      setStage("cards");
    } finally {
      setBusy(false);
    }
  }

  async function readText() {
    if (!text.trim() || busy) return;
    setBusy(true);
    setError(null);
    setLastSource("paste");
    setFromPhoto(false);
    setStage("reading");
    try {
      const rb = await postJson<IntakeReadBack>("/api/intake/menu", { text: text.trim() });
      if (rb.status === "offline") return setStage("offline");
      merge(rb, null);
      setStage("review");
    } catch (err) {
      setError(errorText(err));
      setStage("paste");
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    if (busy) return;
    const bad = kept.find((c) => cardProblem(c));
    if (bad) {
      setShowErrors(true);
      setError(`Check ${bad.name.trim() || "a dish"}: ${cardProblem(bad)}`);
      return;
    }
    setBusy(true);
    setError(null);
    setStage("saving");
    try {
      const newIndex = new Map<number, number>();
      cards.forEach((c, i) => {
        if (!c.removed) newIndex.set(i, newIndex.size);
      });
      const items: IntakeItem[] = kept.map((c) => ({
        ...(c.agent as IntakeItem),
        displayName: c.name.trim(),
        priceNgn: priceOf(c),
        portion: c.portion.trim() || null,
        description: c.description.trim() || null,
        ingredients: c.ingredients,
        mealSlots: c.mealSlots.length ? c.mealSlots : (c.agent?.mealSlots ?? []),
      }));
      const ids = await save({
        items,
        answers: questions
          .filter((q) => key(q.itemIndex, q.tag) in answers)
          .map((q) => ({ itemIndex: newIndex.get(q.itemIndex)!, tag: q.tag, yes: answers[key(q.itemIndex, q.tag)] })),
      });
      let photoFailures = 0;
      const uploads = kept
        .map((c, i) => ({ c, id: ids?.[i] ?? null }))
        .filter((x) => x.c.photo)
        .map(async ({ c, id }) => {
          if (!id) return void photoFailures++;
          try {
            await uploadPhoto("dish", c.photo as File, id);
          } catch {
            photoFailures++;
          }
        });
      await Promise.all(uploads);
      onSaved({ saved: kept.length, photoFailures });
    } catch (err) {
      setError(errorText(err));
      setStage(questions.length ? "question" : "review");
    } finally {
      setBusy(false);
    }
  }

  switch (stage) {
    case "cards":
      return frame({
        stage,
        title: firstTitle,
        help: firstHelp,
        onBack: onFirstBack,
        children: (
          <form
            noValidate
            className="flex flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              void check();
            }}
          >
            <ul className="flex flex-col gap-4">
              {cards.map((c, i) => (
                <DishCard
                  key={c.key}
                  card={c}
                  index={i}
                  showErrors={showErrors}
                  canRemove={cards.length > 1}
                  onChange={(p) => patch(c.key, p)}
                  onRemove={() => setCards((all) => all.filter((x) => x.key !== c.key))}
                />
              ))}
            </ul>
            {cards.length < MAX ? (
              <button
                type="button"
                onClick={() => setCards((all) => [...all, newCard()])}
                className="flex h-12 items-center justify-center gap-2 rounded-card border border-dashed border-line-strong text-[15px] font-medium text-primary hover:border-primary hover:bg-primary-tint"
              >
                <Icon name="plus" size={18} />
                Add another dish
              </button>
            ) : (
              <p className="text-sm text-muted">That&apos;s {MAX} dishes, the most at once. Save these, then add more.</p>
            )}
            <ErrorLine text={error} />
            {showErrors && problems.length > 0 && (
              <p role="alert" className="text-sm font-medium text-danger">
                {problems.length === 1 ? "One dish needs" : `${problems.length} dishes need`} a name and a price.
              </p>
            )}
            <div className="flex flex-col gap-2">
              <Button type="submit" size="lg" block icon="spark" disabled={busy}>
                {filled.length > 1 ? `Check my ${filled.length} dishes` : "Check my menu"}
              </Button>
              <button
                type="button"
                onClick={() => go("paste")}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 self-center rounded-control px-3 text-sm font-medium text-primary hover:bg-primary-tint"
              >
                <Icon name="pencil" size={16} />
                Paste a list instead
              </button>
              <MenuPhotoButton onText={photoText} disabled={busy} />
            </div>
          </form>
        ),
      });

    case "paste":
      return frame({
        stage,
        title: "Paste or type your list",
        help: "Each dish and its price, the way you'd say it. English or Pidgin is fine. You can add photos and details after.",
        onBack: () => go("cards"),
        children: (
          <form
            noValidate
            className="flex flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              void readText();
            }}
          >
            {fromPhoto && (
              <AgentNote>I read this from your photo. Check the names and prices, fix anything wrong, then continue.</AgentNote>
            )}
            <TextArea
              ref={textBox}
              label="Your dishes"
              rows={5}
              placeholder="jollof rice 1200, fried plantain 400, zobo 300"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={2000}
              large
            />
            <ErrorLine text={error} />
            <Button type="submit" size="lg" block icon="spark" disabled={!text.trim() || busy}>
              Read it back to me
            </Button>
            <MenuPhotoButton onText={photoText} disabled={busy} />
          </form>
        ),
      });

    case "reading":
      return frame({ stage, title: "One moment", children: <Reading /> });

    case "saving":
      return frame({
        stage,
        title: "Saving your dishes",
        children: (
          <div role="status" className="flex items-center gap-3 rounded-card border border-line bg-surface p-5 text-[15px]">
            <Icon name="refresh" className="animate-spin text-primary motion-reduce:animate-none" />
            Saving{kept.some((c) => c.photo) ? " and uploading photos" : ""}…
          </div>
        ),
      });

    case "offline":
      return frame({
        stage,
        title: "Please try again soon",
        children: (
          <div className="flex flex-col gap-4">
            <StateNotice
              tone="danger"
              icon="offline"
              title="The menu reader is offline"
              live
              action={
                <Button variant="secondary" icon="refresh" onClick={() => void (lastSource === "paste" ? readText() : check())}>
                  Try again
                </Button>
              }
            >
              It can&apos;t check your dishes right now. Nothing is lost: your dishes are still here.
            </StateNotice>
            <Button variant="ghost" block onClick={() => go(lastSource)}>
              Back to my dishes
            </Button>
          </div>
        ),
      });

    case "review":
      return frame({
        stage,
        title: "Here is your menu",
        help: "Fix anything that's wrong. Your names, prices and descriptions stay exactly as you wrote them.",
        onBack: () => go(lastSource === "paste" ? "paste" : "cards"),
        children: (
          <div className="flex flex-col gap-5">
            {readBack?.sayBack && <AgentNote>{readBack.sayBack}</AgentNote>}
            {readBack && readBack.unclear.length > 0 && (
              <p className="flex items-start gap-2 rounded-card bg-warn-tint p-4 text-[15px] font-medium text-warn">
                <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
                I couldn&apos;t read: {readBack.unclear.map((u) => `“${u}”`).join(", ")}
              </p>
            )}
            {cards.length > 0 ? (
              <ul className="flex flex-col gap-4">
                {cards.map((c, i) => (
                  <DishCard
                    key={c.key}
                    card={c}
                    index={i}
                    review
                    showErrors
                    onChange={(p) => patch(c.key, p)}
                    onRemove={() => patch(c.key, { removed: true })}
                  />
                ))}
              </ul>
            ) : (
              <p className="text-muted">I didn&apos;t find any dishes with prices.</p>
            )}
            <button
              type="button"
              onClick={() => {
                setCards((all) => [...all.filter((c) => !c.removed), newCard()]);
                go("cards");
              }}
              className="flex h-12 items-center justify-center gap-2 rounded-card border border-dashed border-line-strong text-[15px] font-medium text-primary hover:border-primary hover:bg-primary-tint"
            >
              <Icon name="plus" size={18} />
              Add another dish
            </button>
            <p className="-mt-3 text-center text-[13px] text-muted">Your dishes stay; the menu is checked again.</p>
            <AllergenNote />
            <ErrorLine text={error} />
            {questions.length > 0 ? (
              <Button size="lg" block iconAfter="arrow-right" disabled={kept.length === 0} onClick={() => go("question")}>
                Next: {questions.length} quick {questions.length === 1 ? "question" : "questions"}
              </Button>
            ) : (
              <Button size="lg" block icon="check" disabled={kept.length === 0 || busy} onClick={() => void confirm()}>
                {saveVerb} ({kept.length})
              </Button>
            )}
          </div>
        ),
      });

    case "question": {
      const q = questions[qIndex];
      if (!q) return null;
      const last = qIndex + 1 >= questions.length;
      const answered = key(q.itemIndex, q.tag) in answers;
      const answer = (yes: boolean) => {
        setAnswers({ ...answers, [key(q.itemIndex, q.tag)]: yes });
        if (!last) setQIndex(qIndex + 1);
      };
      return frame({
        stage,
        title: q.question,
        help: `Question ${qIndex + 1} of ${questions.length}. People who avoid some foods need to know.`,
        onBack: () => (qIndex > 0 ? setQIndex(qIndex - 1) : go("review")),
        children: (
          <div className="flex flex-col gap-5">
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
                <Button size="lg" block icon="check" disabled={busy} onClick={() => void confirm()}>
                  {saveVerb} ({kept.length})
                </Button>
              </>
            )}
          </div>
        ),
      });
    }
  }
}

/** The step heading: takes focus when the step changes (not on first load), so screen readers announce it. */
export function StepHeading({ title, className }: { title: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    ref.current?.focus();
  }, [title]);
  return (
    <h1 ref={ref} tabIndex={-1} className={className ?? "w-full text-[28px] leading-[1.15] font-medium lg:text-[34px] text-pretty focus:outline-none"}>
      {title}
    </h1>
  );
}
