import "server-only";
import { db, must } from "./db";

// Ilorin and its surroundings. Pins outside this box are refused for now (the sample areas are all in Ilorin).
export const ILORIN = { minLat: 8.38, maxLat: 8.62, minLng: 4.40, maxLng: 4.72, lat: 8.49, lng: 4.55 };

export const inIlorin = (lat: number, lng: number) => lat >= ILORIN.minLat && lat <= ILORIN.maxLat && lng >= ILORIN.minLng && lng <= ILORIN.maxLng;

/** Straight-line distance in metres. */
export function metresBetween(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6_371_000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(bLat - aLat);
  const dLng = rad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** The area whose centre is closest to a pin. Areas drive walking time in plans, so a pin always maps to one. */
export async function nearestArea(lat: number, lng: number): Promise<{ areaId: string; name: string } | null> {
  const rows = must(await db().from("areas").select("area_id, name, centre_lat, centre_lng")) as { area_id: string; name: string; centre_lat: number | null; centre_lng: number | null }[];
  let best: { areaId: string; name: string; d: number } | null = null;
  for (const a of rows) {
    if (a.centre_lat == null || a.centre_lng == null) continue;
    const d = metresBetween(lat, lng, a.centre_lat, a.centre_lng);
    if (!best || d < best.d) best = { areaId: a.area_id, name: a.name, d };
  }
  return best ? { areaId: best.areaId, name: best.name } : null;
}

export interface Place {
  name: string;
  label: string; // name plus street or area, for a list
  lat: number;
  lng: number;
  kind: string;
  metres?: number;
}

type PhotonFeature = { geometry: { coordinates: [number, number] }; properties: Record<string, string | undefined> };

const PHOTON = "https://photon.komoot.io";
const UA = "NaijaPlate/1.0 (hackathon web app)";

async function photon(path: string): Promise<PhotonFeature[]> {
  const res = await fetch(`${PHOTON}${path}`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(6000), cache: "no-store" });
  if (!res.ok) throw new Error(`place search ${res.status}`);
  return ((await res.json()) as { features?: PhotonFeature[] }).features ?? [];
}

function toPlace(f: PhotonFeature): Place | null {
  const p = f.properties;
  const [lng, lat] = f.geometry.coordinates;
  const name = p.name ?? [p.housenumber, p.street].filter(Boolean).join(" ");
  if (!name || !inIlorin(lat, lng)) return null;
  const has = (x?: string) => !x || name.toLowerCase().includes(x.toLowerCase());
  const where = [!has(p.street) ? p.street : null, !has(p.district ?? p.locality ?? p.suburb) ? (p.district ?? p.locality ?? p.suburb) : null].filter(Boolean);
  return { name, label: [name, ...where.slice(0, 1)].join(", "), lat, lng, kind: p.osm_value ?? "place" };
}

/** Search for a place by name, biased to Ilorin. */
export async function searchPlaces(q: string): Promise<Place[]> {
  const feats = await photon(`/api/?q=${encodeURIComponent(`${q} Ilorin`)}&limit=10&lang=en&lat=${ILORIN.lat}&lon=${ILORIN.lng}`);
  const seen = new Set<string>();
  const out: Place[] = [];
  for (const f of feats) {
    const pl = toPlace(f);
    if (!pl) continue;
    const key = pl.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(pl);
  }
  return out.slice(0, 6);
}

const LANDMARK_KINDS = new Set([
  "bank", "school", "college", "university", "place_of_worship", "mosque", "church", "marketplace", "fuel", "hospital", "clinic", "pharmacy",
  "restaurant", "fast_food", "supermarket", "mall", "bus_station", "bus_stop", "police", "post_office", "townhall", "hotel", "atm", "stadium", "park", "kindergarten",
]);

/** Well-known places close to a pin, nearest first, so a vendor can say "near the bank at the junction" by tapping. */
export async function landmarksNear(lat: number, lng: number): Promise<Place[]> {
  const feats = await photon(`/reverse?lat=${lat}&lon=${lng}&radius=0.6&limit=25&lang=en`);
  const seen = new Set<string>();
  const out: Place[] = [];
  for (const f of feats) {
    const pl = toPlace(f);
    if (!pl || !f.properties.name || !LANDMARK_KINDS.has(pl.kind) || seen.has(pl.name.toLowerCase())) continue;
    seen.add(pl.name.toLowerCase());
    out.push({ ...pl, metres: Math.round(metresBetween(lat, lng, pl.lat, pl.lng)) });
  }
  return out.sort((a, b) => (a.metres ?? 0) - (b.metres ?? 0)).slice(0, 6);
}
