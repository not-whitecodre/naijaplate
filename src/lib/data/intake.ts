import "server-only";
import { db, must } from "../db";
import type { AvoidTag, IntakeConfirm, IntakeState, VendorType } from "../contract";
import type { CatalogueDish } from "../agents/intake";

type VendorRow = {
  vendor_id: string;
  business_name: string;
  area_id: string | null;
  landmark_text: string | null;
  vendor_type: string;
  vendor_type_other: string | null;
  open_days: string[];
  open_from: string | null;
  open_to: string | null;
  intake_complete: boolean;
  notes: string | null;
  menu_items: { menu_item_id: string }[];
};

// "details_done" is remembered in notes so a vendor who stops halfway resumes at the menu.
const DETAILS_MARK = "intake:details-done";

export async function vendorForOwner(userId: string): Promise<VendorRow | null> {
  const rows = must(
    await db()
      .from("vendors")
      .select("vendor_id, business_name, area_id, landmark_text, vendor_type, vendor_type_other, open_days, open_from, open_to, intake_complete, notes, menu_items(menu_item_id)")
      .eq("owner_user_id", userId)
      .limit(1),
  ) as unknown as VendorRow[];
  return rows[0] ?? null;
}

export function stateOf(v: VendorRow | null): IntakeState {
  if (!v)
    return { step: "start", vendorId: null, businessName: null, areaId: null, landmark: null, vendorType: null, vendorTypeOther: null, openDays: [], openFrom: null, openTo: null, menuCount: 0 };
  const step: IntakeState["step"] = v.intake_complete ? "done" : !v.area_id ? "location" : !v.notes?.includes(DETAILS_MARK) ? "details" : "menu";
  return {
    step,
    vendorId: v.vendor_id,
    businessName: v.business_name,
    areaId: v.area_id,
    landmark: v.landmark_text,
    vendorType: v.vendor_type as VendorType,
    vendorTypeOther: v.vendor_type === "other" ? v.vendor_type_other : null,
    openDays: v.open_days,
    openFrom: v.open_from?.slice(0, 5) ?? null,
    openTo: v.open_to?.slice(0, 5) ?? null,
    menuCount: v.menu_items?.length ?? 0,
  };
}

export async function startIntake(userId: string, businessName: string): Promise<void> {
  const existing = await vendorForOwner(userId);
  if (existing) {
    must(await db().from("vendors").update({ business_name: businessName }).eq("vendor_id", existing.vendor_id));
    return;
  }
  must(await db().from("vendors").insert({ owner_user_id: userId, business_name: businessName, intake_complete: false, location_precision: "area_only" }));
}

export interface LocationInput {
  areaId: string;
  landmark?: string | null;
  directions?: string | null;
  pin?: { lat: number; lng: number; fromDevice: boolean } | null;
}

/** A pin is exact (precision "gps"); without one we only know the area, plus a landmark if given. */
export async function setLocation(vendorId: string, loc: LocationInput): Promise<void> {
  const pin = loc.pin ?? null;
  must(
    await db()
      .from("vendors")
      .update({
        area_id: loc.areaId,
        landmark_text: loc.landmark ?? null,
        directions: loc.directions ?? null,
        lat: pin?.lat ?? null,
        lng: pin?.lng ?? null,
        location_precision: pin ? "gps" : loc.landmark ? "landmark" : "area_only",
        location_source: pin?.fromDevice ? "gps" : "vendor_typed",
      })
      .eq("vendor_id", vendorId),
  );
}

export async function setDetails(v: { vendorId: string; vendorType: VendorType; vendorTypeOther?: string | null; openDays: string[]; openFrom: string; openTo: string; notes: string | null }): Promise<void> {
  const notes = v.notes?.includes(DETAILS_MARK) ? v.notes : [v.notes, DETAILS_MARK].filter(Boolean).join("\n");
  must(
    await db()
      .from("vendors")
      .update({ vendor_type: v.vendorType, vendor_type_other: v.vendorType === "other" ? v.vendorTypeOther || null : null, open_days: v.openDays, open_from: v.openFrom, open_to: v.openTo, notes })
      .eq("vendor_id", v.vendorId),
  );
}

export async function catalogue(): Promise<CatalogueDish[]> {
  return must(await db().from("dishes").select("dish_id, name, kind, groups, flags, avoid_tags, possible_avoid_tags").order("dish_id")) as CatalogueDish[];
}

/**
 * Save the menu the vendor confirmed. New dishes are added to the catalogue as
 * agent-tagged. A "yes" to "does it have fish?" becomes a confirmed avoid tag on
 * the vendor's item; a "no" removes that possible tag for this item only.
 */
export async function saveMenu(vendorId: string, input: IntakeConfirm, opts: { complete: boolean } = { complete: true }): Promise<{ added: number; skipped: number; menuItemIds: (string | null)[] }> {
  const have = new Set((must(await db().from("menu_items").select("display_name").eq("vendor_id", vendorId)) as { display_name: string }[]).map((m) => m.display_name.trim().toLowerCase()));
  let skipped = 0;
  const known = new Map((await catalogue()).map((d) => [d.dish_id, d]));
  const answers = new Map(input.answers.map((a) => [`${a.itemIndex}:${a.tag}`, a.yes]));
  const rows: Record<string, unknown>[] = [];
  const rowOf: (number | null)[] = []; // for each input item, its index in rows, or null if skipped

  for (const [index, item] of input.items.entries()) {
    if (have.has(item.displayName.trim().toLowerCase())) {
      skipped++;
      rowOf.push(null);
      continue;
    }
    have.add(item.displayName.trim().toLowerCase());
    const yes = (tag: AvoidTag) => answers.get(`${index}:${tag}`) === true;
    const no = (tag: AvoidTag) => answers.get(`${index}:${tag}`) === false;
    let dishId = item.dishId && known.has(item.dishId) ? item.dishId : null;
    const possible = dishId ? known.get(dishId)!.possible_avoid_tags : item.possibleAvoidTags;
    const confirmed = possible.filter(yes);
    if (!dishId) {
      const created = must(
        await db()
          .from("dishes")
          .insert({
            name: item.displayName,
            kind: item.kind,
            groups: item.groups,
            flags: item.flags,
            avoid_tags: [...new Set([...item.avoidTags, ...confirmed])],
            possible_avoid_tags: possible.filter((t) => !yes(t) && !no(t)), // unanswered stays "possible"
            tags_source: "agent",
            notes: "Added by the menu reader; tags suggested by the agent and confirmed by the vendor where asked.",
          })
          .select("dish_id"),
      ) as { dish_id: string }[];
      dishId = created[0].dish_id;
    }
    rowOf.push(rows.length);
    rows.push({
      vendor_id: vendorId,
      dish_id: dishId,
      display_name: item.displayName,
      portion: item.portion,
      default_price_ngn: item.priceNgn,
      meal_slots: item.mealSlots,
      available_by_default: true,
      price_confirmed_at: new Date().toISOString(),
      extra_avoid_tags: confirmed,
      description: item.description?.trim() || null,
      ingredients: [...new Set((item.ingredients ?? []).map((x) => x.trim()).filter(Boolean))].slice(0, 20),
    });
  }
  const ids = rows.length ? (must(await db().from("menu_items").insert(rows).select("menu_item_id")) as { menu_item_id: string }[]).map((r) => r.menu_item_id) : [];
  if (opts.complete) must(await db().from("vendors").update({ intake_complete: true }).eq("vendor_id", vendorId));
  return { added: rows.length, skipped, menuItemIds: rowOf.map((i) => (i == null ? null : (ids[i] ?? null))) };
}
