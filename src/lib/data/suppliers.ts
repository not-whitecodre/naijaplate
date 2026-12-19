import "server-only";
import { db, must } from "../db";
import { metresBetween } from "../geo";
import type { Enquiry, EnquiryStatus, SupplierItem, SupplierListEntry, SupplierProfile } from "../contract";

type ItemRow = { item_id: string; name: string; unit: string; price_ngn: number; in_stock: boolean; updated_at: string };
type SupplierRow = {
  supplier_id: string;
  owner_user_id: string | null;
  business_name: string;
  area_id: string | null;
  landmark_text: string | null;
  description: string | null;
  intake_complete: boolean;
  areas: { name: string } | { name: string }[] | null;
  users: { is_demo: boolean } | { is_demo: boolean }[] | null;
  supplier_items: ItemRow[];
};

const SELECT =
  "supplier_id, owner_user_id, business_name, area_id, landmark_text, description, intake_complete, areas(name), users!owner_user_id(is_demo), supplier_items(item_id, name, unit, price_ngn, in_stock, updated_at)";

const one = <T,>(x: T | T[] | null): T | null => (Array.isArray(x) ? x[0] ?? null : x);

export const itemOf = (r: ItemRow): SupplierItem => ({ itemId: r.item_id, name: r.name, unit: r.unit, priceNgn: r.price_ngn, inStock: r.in_stock, updatedAt: r.updated_at });

function profileOf(r: SupplierRow): SupplierProfile {
  return {
    supplierId: r.supplier_id,
    businessName: r.business_name,
    areaId: r.area_id ?? "",
    areaName: one(r.areas)?.name ?? "",
    landmark: r.landmark_text,
    description: r.description,
    isSample: Boolean(one(r.users)?.is_demo),
    items: [...r.supplier_items].sort((a, b) => a.name.localeCompare(b.name)).map(itemOf),
  };
}

export async function supplierRowForOwner(userId: string): Promise<SupplierRow | null> {
  const rows = must(await db().from("suppliers").select(SELECT).eq("owner_user_id", userId).limit(1)) as unknown as SupplierRow[];
  return rows[0] ?? null;
}

export async function supplierProfile(supplierId: string, opts: { readyOnly?: boolean } = {}): Promise<SupplierProfile | null> {
  const rows = must(await db().from("suppliers").select(SELECT).eq("supplier_id", supplierId).limit(1)) as unknown as SupplierRow[];
  const r = rows[0];
  if (!r || (opts.readyOnly && !r.intake_complete)) return null;
  return profileOf(r);
}

export const profileFromOwner = (r: SupplierRow) => profileOf(r);

/** Every ready supplier, nearest first for a vendor in `vendorAreaId`; `q` matches the business name or an item name. */
export async function suppliersFor(vendorAreaId: string | null, q: string): Promise<SupplierListEntry[]> {
  const rows = must(await db().from("suppliers").select(SELECT).eq("intake_complete", true)) as unknown as SupplierRow[];
  const areas = must(await db().from("areas").select("area_id, centre_lat, centre_lng")) as { area_id: string; centre_lat: number | null; centre_lng: number | null }[];
  const centre = new Map(areas.map((a) => [a.area_id, a]));
  const mine = vendorAreaId ? centre.get(vendorAreaId) : undefined;
  const needle = q.trim().toLowerCase();

  const out: { entry: SupplierListEntry; metres: number }[] = [];
  for (const r of rows) {
    const items = r.supplier_items;
    const matching = needle ? items.filter((i) => i.name.toLowerCase().includes(needle)).map((i) => i.name) : [];
    if (needle && !r.business_name.toLowerCase().includes(needle) && matching.length === 0) continue;
    let metres = Number.POSITIVE_INFINITY;
    let label = "Elsewhere in Ilorin";
    if (r.area_id && r.area_id === vendorAreaId) {
      metres = 0;
      label = "Same area";
    } else if (r.area_id && mine?.centre_lat != null && mine.centre_lng != null) {
      const c = centre.get(r.area_id);
      if (c?.centre_lat != null && c.centre_lng != null) {
        metres = metresBetween(mine.centre_lat, mine.centre_lng, c.centre_lat, c.centre_lng);
        if (metres <= 2000) label = `About ${Math.max(5, Math.round((metres * 1.3) / 80 / 5) * 5)} min walk (approximate)`;
      }
    }
    out.push({
      metres,
      entry: {
        supplierId: r.supplier_id,
        businessName: r.business_name,
        areaName: one(r.areas)?.name ?? "",
        distanceLabel: label,
        description: r.description,
        isSample: Boolean(one(r.users)?.is_demo),
        itemCount: items.length,
        inStockCount: items.filter((i) => i.in_stock).length,
        matchingItems: matching,
      },
    });
  }
  return out.sort((a, b) => a.metres - b.metres || a.entry.businessName.localeCompare(b.entry.businessName)).map((x) => x.entry);
}

type EnquiryRow = {
  enquiry_id: string;
  supplier_id: string;
  vendor_id: string;
  item_name: string | null;
  note: string;
  status: EnquiryStatus;
  created_at: string;
  updated_at: string;
  suppliers: { business_name: string } | { business_name: string }[] | null;
  vendors: { business_name: string } | { business_name: string }[] | null;
};
const ENQUIRY_SELECT = "enquiry_id, supplier_id, vendor_id, item_name, note, status, created_at, updated_at, suppliers(business_name), vendors(business_name)";
export const enquiryOf = (r: EnquiryRow): Enquiry => ({
  enquiryId: r.enquiry_id,
  supplierId: r.supplier_id,
  supplierName: one(r.suppliers)?.business_name ?? "",
  vendorId: r.vendor_id,
  vendorName: one(r.vendors)?.business_name ?? "",
  itemName: r.item_name,
  note: r.note,
  status: r.status,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export async function enquiriesFor(by: { supplierId: string } | { vendorId: string }): Promise<Enquiry[]> {
  let q = db().from("supplier_enquiries").select(ENQUIRY_SELECT);
  q = "supplierId" in by ? q.eq("supplier_id", by.supplierId) : q.eq("vendor_id", by.vendorId);
  return (must(await q.order("created_at", { ascending: false }).limit(50)) as unknown as EnquiryRow[]).map(enquiryOf);
}

export async function enquiryById(id: string): Promise<Enquiry | null> {
  const rows = must(await db().from("supplier_enquiries").select(ENQUIRY_SELECT).eq("enquiry_id", id).limit(1)) as unknown as EnquiryRow[];
  return rows[0] ? enquiryOf(rows[0]) : null;
}
