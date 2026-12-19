import "server-only";
import { db, must } from "../db";
import { metresBetween } from "../geo";
import { isOpenAt, lagosToday } from "../time";
import type { AvoidTag, FoodGroup, Flag, MealSlot } from "../contract";

import { STALE_AFTER_DAYS } from "../rules";
import { imageUrl } from "../storage";

export interface VendorRow {
  vendor_id: string;
  business_name: string;
  area_id: string;
  landmark_text: string | null;
  directions: string | null;
  lat: number | null;
  lng: number | null;
  location_precision: string;
  vendor_type: string;
  vendor_type_other: string | null;
  open_days: string[];
  open_from: string | null;
  open_to: string | null;
  intake_complete: boolean;
  cover_image_path: string | null;
  areas: { name: string } | null;
  users: { is_demo: boolean } | null; // the owner: sample vendors belong to sample accounts
}

export const coverUrl = (v: VendorRow) => imageUrl(v.cover_image_path);
export const isSampleVendor = (v: VendorRow) => Boolean(v.users?.is_demo);

/** A menu item with today's effective availability, price and tags. */
export interface EffectiveItem {
  menuItemId: string;
  vendorId: string;
  dishId: string;
  name: string;
  portion: string | null;
  mealSlots: MealSlot[];
  priceNgn: number; // today's price if set, else the default
  priceState: "fresh" | "stale";
  availableToday: boolean;
  groups: FoodGroup[];
  flags: Flag[];
  avoidTags: AvoidTag[]; // definite + possible + vendor-confirmed extras
  agentTagged: boolean;
  imageUrl?: string | null; // the shop's photo of this dish, else the catalogue photo
  description?: string | null;
  ingredients?: string[];
}

export interface NearVendor {
  vendor: VendorRow;
  walkMinutes: number | null; // null = same area
  openNow: boolean;
}

/** A walk of more than this many metres in a straight line is not "near" (about 30 minutes on foot once bends are counted). */
const NEAR_METRES = 2000;
const WALK_BEND_FACTOR = 1.3; // streets are not straight
const WALK_METRES_PER_MIN = 80;

/**
 * Areas that count as near: the same area, areas whose centres are within 2 km, and any linked areas.
 * Distance comes from stored area centres; a stored link (a walk someone measured) wins over the estimate.
 */
export async function nearAreas(areaId: string): Promise<Map<string, number | null>> {
  const [links, areas] = await Promise.all([
    db().from("area_links").select("other_area_id, approx_walk_minutes").eq("area_id", areaId),
    db().from("areas").select("area_id, centre_lat, centre_lng"),
  ]);
  const map = new Map<string, number | null>([[areaId, null]]);
  const centres = must(areas) as { area_id: string; centre_lat: number | null; centre_lng: number | null }[];
  const here = centres.find((a) => a.area_id === areaId);
  if (here?.centre_lat != null && here.centre_lng != null) {
    for (const a of centres) {
      if (a.area_id === areaId || a.centre_lat == null || a.centre_lng == null) continue;
      const metres = metresBetween(here.centre_lat, here.centre_lng, a.centre_lat, a.centre_lng);
      if (metres <= NEAR_METRES) map.set(a.area_id, Math.max(5, Math.round((metres * WALK_BEND_FACTOR) / WALK_METRES_PER_MIN / 5) * 5));
    }
  }
  for (const l of must(links) as { other_area_id: string; approx_walk_minutes: number }[]) map.set(l.other_area_id, l.approx_walk_minutes);
  return map;
}

export async function vendorsNear(areaId: string, at = new Date()): Promise<NearVendor[]> {
  const areas = await nearAreas(areaId);
  const vendors = must(
    await db()
      .from("vendors")
      .select("vendor_id, business_name, area_id, landmark_text, directions, lat, lng, location_precision, vendor_type, vendor_type_other, open_days, open_from, open_to, intake_complete, cover_image_path, areas(name), users!owner_user_id(is_demo)")
      .in("area_id", [...areas.keys()])
      .eq("intake_complete", true),
  ) as unknown as VendorRow[];
  return vendors
    .map((v) => ({ vendor: v, walkMinutes: areas.get(v.area_id) ?? null, openNow: isOpenAt(v, at) }))
    .sort((a, b) => (a.walkMinutes ?? 0) - (b.walkMinutes ?? 0) || a.vendor.business_name.localeCompare(b.vendor.business_name));
}

export async function vendorById(vendorId: string): Promise<VendorRow | null> {
  const rows = must(
    await db()
      .from("vendors")
      .select("vendor_id, business_name, area_id, landmark_text, directions, lat, lng, location_precision, vendor_type, vendor_type_other, open_days, open_from, open_to, intake_complete, cover_image_path, areas(name), users!owner_user_id(is_demo)")
      .eq("vendor_id", vendorId)
      .limit(1),
  ) as unknown as VendorRow[];
  return rows[0] ?? null;
}

type ItemRow = {
  menu_item_id: string;
  vendor_id: string;
  dish_id: string;
  display_name: string;
  portion: string | null;
  default_price_ngn: number;
  meal_slots: MealSlot[];
  available_by_default: boolean;
  price_confirmed_at: string;
  extra_avoid_tags: AvoidTag[];
  image_path: string | null;
  description: string | null;
  ingredients: string[];
  dishes: { groups: FoodGroup[]; flags: Flag[]; avoid_tags: AvoidTag[]; possible_avoid_tags: AvoidTag[]; tags_source: string; image_path: string | null };
  board_entries: { board_date: string; available_today: boolean; price_today_ngn: number | null }[];
};

/** Menu items for some vendors, or some item ids, with today's board applied. */
export async function effectiveItems(filter: { vendorIds?: string[]; menuItemIds?: string[] }, at = new Date()): Promise<EffectiveItem[]> {
  const today = lagosToday(at);
  let q = db()
    .from("menu_items")
    .select(
      "menu_item_id, vendor_id, dish_id, display_name, portion, default_price_ngn, meal_slots, available_by_default, price_confirmed_at, extra_avoid_tags, image_path, description, ingredients, dishes(groups, flags, avoid_tags, possible_avoid_tags, tags_source, image_path), board_entries(board_date, available_today, price_today_ngn)",
    )
    .eq("board_entries.board_date", today);
  if (filter.vendorIds) q = q.in("vendor_id", filter.vendorIds);
  if (filter.menuItemIds) q = q.in("menu_item_id", filter.menuItemIds);
  const rows = must(await q.order("menu_item_id")) as unknown as ItemRow[];
  const staleBefore = at.getTime() - STALE_AFTER_DAYS * 86_400_000;

  return rows.map((r) => {
    const board = r.board_entries?.find((b) => b.board_date === today);
    const priceToday = board?.price_today_ngn ?? null;
    const avoid = new Set<AvoidTag>([...r.dishes.avoid_tags, ...r.dishes.possible_avoid_tags, ...r.extra_avoid_tags]);
    return {
      menuItemId: r.menu_item_id,
      vendorId: r.vendor_id,
      dishId: r.dish_id,
      name: r.display_name,
      portion: r.portion,
      mealSlots: r.meal_slots,
      priceNgn: priceToday ?? r.default_price_ngn,
      priceState: priceToday != null || new Date(r.price_confirmed_at).getTime() >= staleBefore ? "fresh" : "stale",
      availableToday: board ? board.available_today : r.available_by_default,
      groups: r.dishes.groups,
      flags: r.dishes.flags,
      avoidTags: [...avoid],
      agentTagged: r.dishes.tags_source === "agent",
      imageUrl: imageUrl(r.image_path ?? r.dishes.image_path),
      description: r.description,
      ingredients: r.ingredients ?? [],
    };
  });
}

export function distanceLabel(walkMinutes: number | null): string {
  return walkMinutes == null ? "Same area" : `About ${walkMinutes} min walk (approximate)`;
}
