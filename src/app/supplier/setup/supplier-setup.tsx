"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Area, SessionUser } from "@/lib/contract";
import { AreaPicker } from "@/components/eater-fields";
import { Icon } from "@/components/icons";
import { RequireSession } from "@/components/require-session";
import { nextPathFor, postJson, readJson, sessionChanged } from "@/components/session";
import { DESC_MAX, ItemFields, itemProblem, priceOf } from "@/components/supplier/parts";
import { Button } from "@/components/ui/button";
import { TextArea, TextField } from "@/components/ui/field";
import { Skeleton, StepSkeleton } from "@/components/ui/skeleton";

type Row = { key: number; name: string; unit: string; price: string };
const MAX_ITEMS = 20;
let nextKey = 1;
const blank = (): Row => ({ key: nextKey++, name: "", unit: "", price: "" });

function Setup() {
  const router = useRouter();
  const [areas, setAreas] = useState<Area[] | null>(null);
  const [areasFailed, setAreasFailed] = useState(false);
  const [name, setName] = useState("");
  const [areaId, setAreaId] = useState<string | null>(null);
  const [landmark, setLandmark] = useState("");
  const [description, setDescription] = useState("");
  const [rows, setRows] = useState<Row[]>(() => [blank()]);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/areas")
      .then((r) => readJson<Area[]>(r))
      .then(setAreas)
      .catch(() => setAreasFailed(true));
  }, []);

  const problems = [
    !name.trim() && "Add your business name.",
    !areaId && "Pick your area.",
    ...rows.map((r, i) => {
      const p = itemProblem(r);
      return p && `Item ${i + 1}: ${p}`;
    }),
  ].filter(Boolean) as string[];

  async function finish() {
    setTried(true);
    if (problems.length || busy || !areaId) return;
    setBusy(true);
    setError(null);
    try {
      const user = await postJson<SessionUser>("/api/supplier/setup", {
        businessName: name.trim(),
        areaId,
        landmark: landmark.trim() || undefined,
        description: description.trim() || undefined,
        items: rows.map((r) => ({ name: r.name.trim(), unit: r.unit.trim(), priceNgn: priceOf(r.price) })),
      });
      sessionChanged();
      router.push(nextPathFor(user));
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't save. Try again.");
      setBusy(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void finish();
      }}
      className="flex flex-col gap-8"
    >
      <div className="flex flex-col gap-2">
        <h1 className="text-[30px] leading-tight font-semibold text-pretty lg:text-[34px]">Set up your supplies</h1>
        <p className="text-base text-muted">One page. Food vendors near you will see your business and your price list.</p>
      </div>

      <section className="flex flex-col gap-5">
        <TextField
          label="Business name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          autoComplete="organization"
          error={tried && !name.trim() ? "Add your business name." : undefined}
        />
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Area</p>
          {areas ? (
            <AreaPicker areas={areas} value={areaId} onChange={setAreaId} onPlace={setLandmark} />
          ) : areasFailed ? (
            <p className="text-sm text-danger">Couldn&apos;t load the areas. Check your connection and reload.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2" role="status">
              <span className="sr-only">Loading areas</span>
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 rounded-control" />
              ))}
            </div>
          )}
          {tried && !areaId && <p className="text-sm font-medium text-danger">Pick your area.</p>}
        </div>
        <TextField
          label="A place people know near you (optional)"
          hint="For example, a market, a junction or a school. Vendors see it with your business name."
          value={landmark}
          onChange={(e) => setLandmark(e.target.value)}
          maxLength={120}
          autoComplete="off"
        />
        <TextArea
          label="What you do, in a line (optional)"
          hint={`${description.length} of ${DESC_MAX}. For example: Rice and beans by the bag, Oja-Oba market, Monday to Saturday.`}
          value={description}
          onChange={(e) => setDescription(e.target.value.slice(0, DESC_MAX))}
          maxLength={DESC_MAX}
          rows={2}
        />
      </section>

      <section aria-labelledby="sell-h" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="sell-h" className="text-xl font-medium">
            What do you sell?
          </h2>
          <p className="text-[15px] text-muted">Your price per unit, as you sell it. You can change these any time.</p>
        </div>
        <ol className="np-stagger flex flex-col gap-3">
          {rows.map((r, i) => (
            <li key={r.key} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-muted">Item {i + 1}</p>
                {rows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setRows(rows.filter((x) => x.key !== r.key))}
                    className="-mr-2 inline-flex h-11 items-center gap-1 rounded-control px-2 text-sm font-medium text-danger hover:bg-danger-tint"
                  >
                    <Icon name="x" size={16} />
                    Remove
                  </button>
                )}
              </div>
              <ItemFields
                idPrefix={`item-${r.key}`}
                value={r}
                onChange={(v) => setRows(rows.map((x) => (x.key === r.key ? { ...x, ...v } : x)))}
                showErrors={tried}
              />
              {tried && itemProblem(r) && <p className="text-sm font-medium text-danger">{itemProblem(r)}</p>}
            </li>
          ))}
        </ol>
        {rows.length < MAX_ITEMS ? (
          <button
            type="button"
            onClick={() => setRows([...rows, blank()])}
            className="flex h-12 items-center justify-center gap-2 rounded-card border border-dashed border-line-strong text-[15px] font-medium text-primary hover:border-primary hover:bg-primary-tint"
          >
            <Icon name="plus" size={18} />
            Add another
          </button>
        ) : (
          <p className="text-sm text-muted">That&apos;s 20, the most for now.</p>
        )}
      </section>

      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-control bg-danger-tint px-4 py-3 text-sm font-medium text-danger">
          <Icon name="alert" size={18} className="mt-px shrink-0" />
          {error}
        </p>
      )}
      {tried && problems.length > 0 && <p className="text-sm font-medium text-warn">{problems[0]}</p>}

      <Button type="submit" size="lg" block loading={busy} iconAfter="check">
        Finish
      </Button>
    </form>
  );
}

export function SupplierSetup() {
  return (
    <RequireSession allow={(u) => u.role === "supplier" && u.needsOnboarding} fallback={<StepSkeleton label="Loading" />}>
      {() => <Setup />}
    </RequireSession>
  );
}
