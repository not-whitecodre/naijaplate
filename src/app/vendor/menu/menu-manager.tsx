"use client";

import { WriteForMe } from "@/components/menu-builder/write-for-me";
import type { MealSlot } from "@/lib/contract";
import { ChipInput } from "@/components/menu-builder/chip-input";
import { DESC_MAX, MealSlotChips } from "@/components/menu-builder/dish-card";
import { Dialog } from "@/components/dialog";
import { useCallback, useEffect, useState } from "react";
import type { SessionUser, VendorDetail } from "@/lib/contract";
import { AvailabilitySwitch } from "@/components/availability-switch";
import { toast } from "@/components/toast";
import { cx } from "@/components/cx";
import { FoodGroupTags } from "@/components/food-groups";
import { Icon } from "@/components/icons";
import { RequireSession } from "@/components/require-session";
import { isReadyVendor, readJson, sendJson } from "@/components/session";
import { Button, ButtonLink } from "@/components/ui/button";
import { TextArea, TextField } from "@/components/ui/field";
import { StateNotice } from "@/components/ui/notice";
import { Price } from "@/components/ui/price";
import { ListSkeleton, PageSkeleton } from "@/components/ui/skeleton";
import { SampleLocked, VendorPageHead } from "@/components/vendor-page";
import { PhotoUpload } from "@/components/photo-upload";
import { DishPhoto } from "@/components/vendor-photo";
import { setAvailability } from "@/mocks/api";

/*
  The seller's menu: every dish with its price, portion and today's switch.
  Change and Remove edit the menu itself (real vendors only).
*/

type Dish = VendorDetail["menu"][number];
type Note = { tone: "ok" | "danger"; text: string } | null;

/** Phones and small tablets: edit in a bottom sheet instead of inside the list. */
function useIsNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return narrow;
}

function plansText(n: number) {
  return `${n} ${n === 1 ? "plan is" : "plans are"} being updated.`;
}

function EditRow({
  dish,
  onSaved,
  onCancel,
  onPhoto,
  sheet,
}: {
  sheet?: boolean;
  dish: Dish;
  onSaved: (d: Dish) => void;
  onCancel: () => void;
  onPhoto: (url: string | null) => void;
}) {
  const [photo, setPhoto] = useState(dish.imageUrl ?? null);
  const [name, setName] = useState(dish.name);
  const [price, setPrice] = useState(String(dish.priceNgn));
  const [portion, setPortion] = useState(dish.portion ?? "");
  const [description, setDescription] = useState(dish.description ?? "");
  const [ingredients, setIngredients] = useState<string[]>(
    dish.ingredients ?? [],
  );
  const [slots, setSlots] = useState<MealSlot[]>(dish.mealSlots);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const priceNum = Number(price || 0);
  const problem = !name.trim()
    ? "Give the dish a name."
    : priceNum < 50
      ? "The price must be at least ₦50."
      : null;

  async function save() {
    if (problem || busy) return;
    setBusy(true);
    setError(null);
    const patch = {
      ...(name.trim() !== dish.name ? { name: name.trim() } : {}),
      ...(priceNum !== dish.priceNgn ? { priceNgn: priceNum } : {}),
      ...((portion.trim() || null) !== dish.portion
        ? { portion: portion.trim() || null }
        : {}),
      ...((description.trim() || null) !== (dish.description ?? null)
        ? { description: description.trim() || null }
        : {}),
      ...(ingredients.join("\n") !== (dish.ingredients ?? []).join("\n")
        ? { ingredients }
        : {}),
      ...(slots.join() !== dish.mealSlots.join() ? { mealSlots: slots } : {}),
    };
    try {
      if (Object.keys(patch).length)
        await sendJson(
          `/api/vendor/menu/${encodeURIComponent(dish.menuItemId)}`,
          "PATCH",
          patch,
        );
      onSaved({
        ...dish,
        name: name.trim(),
        priceNgn: priceNum,
        portion: portion.trim() || null,
        description: description.trim() || null,
        ingredients,
        mealSlots: slots,
        imageUrl: photo,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "That didn't save. Try again.",
      );
      setBusy(false);
    }
  }

  return (
    <form
      noValidate
      className={sheet ? "flex flex-col gap-5 px-2" : "flex flex-col gap-5 bg-primary-tint/40 p-5"}
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <PhotoUpload
        target="dish"
        menuItemId={dish.menuItemId}
        url={photo}
        name={dish.name}
        onChange={(u) => {
          setPhoto(u);
          onPhoto(u);
        }}
      />
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_160px_minmax(0,1fr)]">
        <TextField
          label="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
        />
        <TextField
          label="Price"
          prefix="₦"
          inputMode="numeric"
          value={price}
          onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))}
          error={price && problem?.includes("price") ? problem : undefined}
        />
        <TextField
          label="Portion (optional)"
          placeholder="1 plate"
          value={portion}
          onChange={(e) => setPortion(e.target.value)}
          maxLength={40}
        />
      </div>
      <TextArea
        label="Description (optional)"
        hint={`${description.length} of ${DESC_MAX}. What people should know: how it's cooked, what comes with it.`}
        rows={2}
        value={description}
        onChange={(e) => setDescription(e.target.value.slice(0, DESC_MAX))}
        maxLength={DESC_MAX}
      />
      <WriteForMe name={name} ingredients={ingredients} portion={portion} current={description} max={DESC_MAX} onUse={setDescription} />
      <ChipInput
        label="Main ingredients (optional)"
        hint="Type one, then press Enter or a comma."
        values={ingredients}
        onChange={setIngredients}
      />
      <MealSlotChips value={slots} onChange={setSlots} />
      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 text-sm font-medium text-danger"
        >
          <Icon name="alert" size={18} className="mt-px" />
          {error}
        </p>
      )}
      <div
        className={
          sheet
            ? "sticky bottom-0 -mx-5 -mb-3 flex gap-3 border-t border-line bg-surface px-5 py-3 [&>button]:flex-1"
            : "flex flex-wrap gap-3"
        }
      >
        <Button loading={busy} type="submit" disabled={!!problem}>
          Save
        </Button>
        <Button variant="ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function Menu({ user }: { user: SessionUser }) {
  const vendorId = user.vendorId ?? "";
  const locked = user.isSample;
  const [dishes, setDishes] = useState<Dish[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const phone = useIsNarrow();
  const editingDish = phone && editing ? (dishes?.find((x) => x.menuItemId === editing) ?? null) : null;
  const [confirming, setConfirming] = useState<string | null>(null);
  const [note, setNote] = useState<Note>(null);

  const fetchMenu = useCallback(async () => {
    setFailed(false);
    setDishes(null);
    try {
      const v = await fetch(`/api/vendors/${encodeURIComponent(vendorId)}`, {
        cache: "no-store",
      }).then((r) => readJson<VendorDetail>(r));
      setDishes(v.menu);
    } catch {
      setFailed(true);
    }
  }, [vendorId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchMenu();
  }, [fetchMenu]);

  const replace = (d: Dish) =>
    setDishes(
      (all) => all?.map((x) => (x.menuItemId === d.menuItemId ? d : x)) ?? null,
    );

  async function toggle(d: Dish) {
    if (busy) return;
    setBusy(d.menuItemId);
    setNote(null);
    try {
      const res = await setAvailability(d.menuItemId, !d.availableToday);
      replace({ ...d, availableToday: !d.availableToday });
      toast(
        d.availableToday
          ? `${d.name} marked sold out.${res.eatersReplanned > 0 ? ` ${plansText(res.eatersReplanned)}` : ""}`
          : `${d.name} is available again.`,
      );
    } catch (err) {
      setNote({
        tone: "danger",
        text:
          err instanceof Error ? err.message : "That didn't save. Try again.",
      });
    } finally {
      setBusy(null);
    }
  }

  async function remove(d: Dish) {
    if (busy) return;
    setBusy(d.menuItemId);
    setNote(null);
    try {
      const res = await sendJson<{ ok: true; eatersReplanned?: number }>(
        `/api/vendor/menu/${encodeURIComponent(d.menuItemId)}`,
        "DELETE",
      );
      setDishes(
        (all) => all?.filter((x) => x.menuItemId !== d.menuItemId) ?? null,
      );
      toast(
        `${d.name} is off your menu.${res.eatersReplanned ? ` ${plansText(res.eatersReplanned)}` : ""}`,
      );
      setConfirming(null);
    } catch (err) {
      setNote({
        tone: "danger",
        text:
          err instanceof Error
            ? err.message
            : "That didn't go through. Try again.",
      });
    } finally {
      setBusy(null);
    }
  }

  const toRemove = confirming
    ? (dishes?.find((x) => x.menuItemId === confirming) ?? null)
    : null;
  const available = dishes?.filter((d) => d.availableToday).length ?? 0;

  return (
    <div className="flex flex-col gap-8">
      <VendorPageHead
        title="Your menu"
        shop={user.vendorName ?? user.displayName}
        sample={user.isSample}
        intro="Switch a dish off when it sells out; it comes back on by itself tomorrow. Change a price any time."
        action={
          !locked && (
            <ButtonLink
              href="/vendor/menu/add"
              icon="plus"
              className="self-start sm:self-auto"
            >
              Add dishes
            </ButtonLink>
          )
        }
      />
      {locked && <SampleLocked />}

      <div aria-live="polite" className="empty:hidden">
        {note && (
          <p
            className={cx(
              "flex items-start gap-2 rounded-control px-4 py-3 text-sm font-medium",
              note.tone === "ok"
                ? "bg-ok-tint text-ok"
                : "bg-danger-tint text-danger",
            )}
          >
            <Icon
              name={note.tone === "ok" ? "check" : "alert"}
              size={18}
              className="mt-px"
            />
            {note.text}
          </p>
        )}
      </div>

      {failed && (
        <StateNotice
          tone="danger"
          icon="offline"
          title="Couldn't load your menu"
          live
          action={
            <Button
              variant="secondary"
              icon="refresh"
              onClick={() => void fetchMenu()}
            >
              Try again
            </Button>
          }
        >
          Check your connection, then try again.
        </StateNotice>
      )}
      {!failed && !dishes && <ListSkeleton rows={5} label="Loading your menu" />}

      {dishes && dishes.length === 0 && (
        <StateNotice
          tone="primary"
          icon="list"
          title="No dishes yet"
          action={
            !locked && (
              <ButtonLink href="/vendor/menu/add" icon="plus">
                Add dishes
              </ButtonLink>
            )
          }
        >
          Type your menu the way you&apos;d say it and I&apos;ll read it back to
          you.
        </StateNotice>
      )}

      {dishes && dishes.length > 0 && (
        <section aria-labelledby="menu-h" className="flex flex-col gap-3">
          <h2 id="menu-h" className="text-sm text-muted">
            {dishes.length} {dishes.length === 1 ? "dish" : "dishes"},{" "}
            {available} available today
          </h2>
          <ul className="np-stagger flex flex-col divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            {dishes.map((d) => {
              if (editing === d.menuItemId && !phone) {
                return (
                  <li key={d.menuItemId}>
                    <EditRow
                      dish={d}
                      onCancel={() => setEditing(null)}
                      onPhoto={(u) => replace({ ...d, imageUrl: u })}
                      onSaved={(nd) => {
                        replace(nd);
                        setEditing(null);
                        toast(`${nd.name} saved.`);
                      }}
                    />
                  </li>
                );
              }
              return (
                <li
                  key={d.menuItemId}
                  className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:gap-6"
                >
                  <div className="flex min-w-0 flex-1 gap-4">
                    {!d.imageUrl && !locked ? (
                      // No photo yet: the empty spot is the way to add one (opens the dish editor, which has the photo picker).
                      <button
                        type="button"
                        onClick={() => {
                          setConfirming(null);
                          setEditing(d.menuItemId);
                        }}
                        className="flex size-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-control border border-dashed border-primary/50 bg-primary-tint/50 text-[11px] font-medium text-primary hover:bg-primary-tint sm:size-16"
                      >
                        <Icon name="camera" size={18} />
                        Add photo<span className="sr-only"> of {d.name}</span>
                      </button>
                    ) : (
                      <DishPhoto
                        url={d.imageUrl}
                        name={d.name}
                        className="size-14 shrink-0 sm:size-16"
                      />
                    )}
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <div className="flex items-baseline justify-between gap-3 md:justify-start">
                        <p
                          className={cx(
                            "text-lg leading-tight font-medium",
                            !d.availableToday && "text-muted",
                          )}
                        >
                          {d.name}
                        </p>
                        <Price amount={d.priceNgn} className="md:hidden" />
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                        {d.portion && (
                          <span className="text-sm text-muted">
                            {d.portion}
                          </span>
                        )}
                        <FoodGroupTags groups={d.groups} />
                      </div>
                    </div>
                  </div>
                  <Price
                    amount={d.priceNgn}
                    className="hidden w-24 text-right md:block"
                  />
                  <div className="flex flex-wrap items-center gap-2 md:flex-nowrap">
                    <AvailabilitySwitch
                      name={d.name}
                      on={d.availableToday}
                      saving={busy === d.menuItemId}
                      disabled={busy !== null}
                      onToggle={() => void toggle(d)}
                    />
                    {!locked && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirming(null);
                            setEditing(d.menuItemId);
                          }}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-sm font-medium text-primary hover:bg-primary-tint"
                        >
                          <Icon name="pencil" size={16} />
                          Change<span className="sr-only"> {d.name}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(null);
                            setConfirming(d.menuItemId);
                          }}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-sm font-medium text-danger hover:bg-danger-tint"
                        >
                          <Icon name="x" size={16} />
                          Remove<span className="sr-only"> {d.name}</span>
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {editingDish && (
        <Dialog title={`Change ${editingDish.name}`} onClose={() => setEditing(null)}>
          <EditRow
            sheet
            dish={editingDish}
            onCancel={() => setEditing(null)}
            onPhoto={(u) => replace({ ...editingDish, imageUrl: u })}
            onSaved={(nd) => {
              replace(nd);
              setEditing(null);
              toast(`${nd.name} saved.`);
            }}
          />
        </Dialog>
      )}
      {toRemove && (
        <Dialog
          title={`Remove ${toRemove.name}?`}
          onClose={() => busy === null && setConfirming(null)}
        >
          <div className="flex flex-col gap-4 px-2 pb-2">
            <p className="text-[15px] text-ink/80">
              It comes off your menu and your shop page. People whose plan uses
              it today get that meal planned again.
            </p>
            {note?.tone === "danger" && (
              <p role="alert" className="text-sm font-medium text-danger">
                {note.text}
              </p>
            )}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="ghost"
                disabled={busy !== null}
                onClick={() => setConfirming(null)}
              >
                Keep it
              </Button>
              <Button
                variant="danger"
                icon="x"
                disabled={busy !== null}
                onClick={() => void remove(toRemove)}
              >
                {busy === toRemove.menuItemId ? "Removing…" : "Remove dish"}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}

export function MenuManager() {
  return (
    <RequireSession
      allow={isReadyVendor}
      fallback={
        <PageSkeleton label="Loading your menu">
          <ListSkeleton rows={5} label="" />
        </PageSkeleton>
      }
    >
      {(user) => <Menu user={user} />}
    </RequireSession>
  );
}
