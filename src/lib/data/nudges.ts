import "server-only";
import { db, must } from "../db";
import { lagosToday } from "../time";
import { STALE_AFTER_DAYS } from "../rules";
import type { VendorNudge } from "../contract";

// The app takes the initiative with vendors: a few one-tap questions a day.
// Items that eaters' plans use today are asked about first (demand-driven).
const MAX_AVAILABILITY_QUESTIONS = 3;
const YES = "Yes, still available";
const NO = "No, sold out";
const PRICES_OK = "Yes, prices are correct";
const PRICES_CHANGED = "Some prices changed";

type NudgeRow = {
  nudge_id: string;
  kind: VendorNudge["kind"];
  question_text: string;
  options: string[];
  menu_item_id: string | null;
  status: string;
};

const toView = (n: NudgeRow): VendorNudge => ({
  nudgeId: n.nudge_id,
  kind: n.kind,
  question: n.question_text,
  options: n.options,
  menuItemId: n.menu_item_id,
});

/** Menu item ids that today's current eater plans use. */
export async function itemsInTodaysPlans(vendorId?: string): Promise<Map<string, string[]>> {
  let q = db()
    .from("planned_items")
    .select("menu_item_id, planned_meals!inner(vendor_id, meal_plans!inner(user_id, plan_date, status))")
    .eq("planned_meals.meal_plans.plan_date", lagosToday())
    .eq("planned_meals.meal_plans.status", "current")
    .not("menu_item_id", "is", null);
  if (vendorId) q = q.eq("planned_meals.vendor_id", vendorId);
  const rows = must(await q) as unknown as { menu_item_id: string; planned_meals: { meal_plans: { user_id: string } } }[];
  const byItem = new Map<string, string[]>();
  for (const r of rows) {
    const users = byItem.get(r.menu_item_id) ?? [];
    if (!users.includes(r.planned_meals.meal_plans.user_id)) users.push(r.planned_meals.meal_plans.user_id);
    byItem.set(r.menu_item_id, users);
  }
  return byItem;
}

/** Today's open questions for a vendor, creating today's set the first time they look. */
export async function todaysNudges(vendorId: string): Promise<VendorNudge[]> {
  const today = lagosToday();
  const existing = must(
    await db().from("vendor_nudges").select("nudge_id, kind, question_text, options, menu_item_id, status").eq("vendor_id", vendorId).eq("nudge_date", today).order("created_at"),
  ) as NudgeRow[];
  if (existing.length) return existing.filter((n) => n.status === "open").map(toView);

  const items = must(
    await db()
      .from("menu_items")
      .select("menu_item_id, display_name, price_confirmed_at, available_by_default, board_entries(board_date)")
      .eq("vendor_id", vendorId)
      .eq("board_entries.board_date", today)
      .order("menu_item_id"),
  ) as { menu_item_id: string; display_name: string; price_confirmed_at: string; available_by_default: boolean; board_entries: unknown[] }[];
  const unanswered = items.filter((i) => i.available_by_default && !i.board_entries?.length);
  const demanded = await itemsInTodaysPlans(vendorId);
  const ordered = [...unanswered.filter((i) => demanded.has(i.menu_item_id)), ...unanswered.filter((i) => !demanded.has(i.menu_item_id))];

  const rows: Record<string, unknown>[] = ordered.slice(0, MAX_AVAILABILITY_QUESTIONS).map((i) => ({
    vendor_id: vendorId,
    menu_item_id: i.menu_item_id,
    kind: "still_available",
    question_text: `Do you still have ${i.display_name} today?`,
    options: [YES, NO],
    nudge_date: today,
  }));
  const oldest = items.reduce((min, i) => Math.min(min, new Date(i.price_confirmed_at).getTime()), Date.now());
  const days = Math.floor((Date.now() - oldest) / 86_400_000);
  if (days > STALE_AFTER_DAYS) {
    rows.push({
      vendor_id: vendorId,
      kind: "prices_still_correct",
      question_text: `Some of your prices were last checked ${days} days ago. Are they still correct?`,
      options: [PRICES_OK, PRICES_CHANGED],
      nudge_date: today,
    });
  }
  if (!rows.length) return [];
  const created = must(await db().from("vendor_nudges").insert(rows).select("nudge_id, kind, question_text, options, menu_item_id, status")) as NudgeRow[];
  return created.map(toView);
}

export interface NudgeAnswerResult {
  soldOutItemId: string | null;
  soldOutName: string | null;
  affectedEaters: string[];
}

/** Record a vendor's tap. Returns who needs a replan when something sold out. */
export async function answerNudge(vendorId: string, nudgeId: string, answer: string): Promise<NudgeAnswerResult | { error: string; status: number }> {
  const rows = must(
    await db()
      .from("vendor_nudges")
      .select("nudge_id, kind, options, status, menu_item_id, menu_items(display_name)")
      .eq("nudge_id", nudgeId)
      .eq("vendor_id", vendorId)
      .limit(1),
  ) as unknown as (NudgeRow & { menu_items: { display_name: string } | null })[];
  const n = rows[0];
  if (!n) return { error: "Question not found.", status: 404 };
  if (n.status !== "open") return { error: "This question was already answered.", status: 409 };
  if (!n.options.includes(answer)) return { error: "Choose one of the buttons.", status: 400 };

  const now = new Date().toISOString();
  must(await db().from("vendor_nudges").update({ status: "answered", answer, answered_at: now }).eq("nudge_id", nudgeId).eq("status", "open"));
  const none: NudgeAnswerResult = { soldOutItemId: null, soldOutName: null, affectedEaters: [] };

  if (n.kind === "still_available" && n.menu_item_id) {
    const available = answer === YES;
    must(
      await db()
        .from("board_entries")
        .upsert(
          { menu_item_id: n.menu_item_id, board_date: lagosToday(), available_today: available, set_via: "agent_question", set_at: now },
          { onConflict: "menu_item_id,board_date" },
        ),
    );
    if (available) return none;
    const demanded = await itemsInTodaysPlans(vendorId);
    return { soldOutItemId: n.menu_item_id, soldOutName: n.menu_items?.display_name ?? "An item", affectedEaters: demanded.get(n.menu_item_id) ?? [] };
  }
  if (n.kind === "prices_still_correct" && answer === PRICES_OK) {
    must(await db().from("menu_items").update({ price_confirmed_at: now }).eq("vendor_id", vendorId));
  }
  return none;
}

/** The vendor sets a dish's availability for today directly. Returns who needs a replan. */
export async function setAvailability(vendorId: string, menuItemId: string, available: boolean): Promise<NudgeAnswerResult | { error: string; status: number }> {
  const rows = must(
    await db().from("menu_items").select("menu_item_id, display_name").eq("menu_item_id", menuItemId).eq("vendor_id", vendorId).limit(1),
  ) as { menu_item_id: string; display_name: string }[];
  if (!rows[0]) return { error: "That dish is not on your menu.", status: 404 };
  must(
    await db()
      .from("board_entries")
      .upsert(
        { menu_item_id: menuItemId, board_date: lagosToday(), available_today: available, set_via: "today_list", set_at: new Date().toISOString() },
        { onConflict: "menu_item_id,board_date" },
      ),
  );
  // Any open question about this dish today is now answered.
  must(
    await db()
      .from("vendor_nudges")
      .update({ status: "answered", answer: available ? YES : NO, answered_at: new Date().toISOString() })
      .eq("vendor_id", vendorId)
      .eq("menu_item_id", menuItemId)
      .eq("nudge_date", lagosToday())
      .eq("status", "open"),
  );
  if (available) return { soldOutItemId: null, soldOutName: null, affectedEaters: [] };
  const demanded = await itemsInTodaysPlans(vendorId);
  return { soldOutItemId: menuItemId, soldOutName: rows[0].display_name, affectedEaters: demanded.get(menuItemId) ?? [] };
}
