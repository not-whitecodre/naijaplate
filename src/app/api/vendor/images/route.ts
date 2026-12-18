import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";
import { shopOwner } from "@/lib/shop-guard";
import { imageUrl, removeImage, storeImage } from "@/lib/storage";

// Photos: POST multipart/form-data { target: "cover" | "dish", menuItemId?, file } -> { url }
//         DELETE JSON { target, menuItemId? } -> { ok }
// A new photo replaces the old one. JPG, PNG or WebP, up to 3 MB. Real vendors only.

type Target = { target: "cover" } | { target: "dish"; menuItemId: string };

async function currentPath(vendorId: string, t: Target): Promise<{ ok: true; path: string | null } | { ok: false }> {
  if (t.target === "cover") {
    const v = must(await db().from("vendors").select("cover_image_path").eq("vendor_id", vendorId).limit(1)) as { cover_image_path: string | null }[];
    return { ok: true, path: v[0]?.cover_image_path ?? null };
  }
  const m = must(await db().from("menu_items").select("image_path").eq("menu_item_id", t.menuItemId).eq("vendor_id", vendorId).limit(1)) as { image_path: string | null }[];
  return m[0] ? { ok: true, path: m[0].image_path } : { ok: false };
}

async function save(vendorId: string, t: Target, path: string | null) {
  if (t.target === "cover") must(await db().from("vendors").update({ cover_image_path: path }).eq("vendor_id", vendorId));
  else must(await db().from("menu_items").update({ image_path: path }).eq("menu_item_id", t.menuItemId).eq("vendor_id", vendorId));
}

function parseTarget(target: unknown, menuItemId: unknown): Target | null {
  if (target === "cover") return { target: "cover" };
  if (target === "dish" && typeof menuItemId === "string" && menuItemId.length > 0 && menuItemId.length <= 40) return { target: "dish", menuItemId };
  return null;
}

export const POST = handle(async (req: Request) => {
  const r = await shopOwner({ write: true, needMenu: true });
  if (r.error) return r.error;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const t = parseTarget(form?.get("target"), form?.get("menuItemId"));
  if (!form || !t || !(file instanceof File)) return fail(400, "Choose a photo and say where it goes.");
  const vendorId = r.vendor.vendor_id;
  const cur = await currentPath(vendorId, t);
  if (!cur.ok) return fail(404, "That dish is not on your menu.");
  const stored = await storeImage(file, t.target === "cover" ? `shops/${vendorId}` : `shops/${vendorId}/dishes`);
  if ("error" in stored) return fail(stored.status, stored.error);
  await save(vendorId, t, stored.path);
  await removeImage(cur.path);
  return NextResponse.json({ url: imageUrl(stored.path) });
});

export const DELETE = handle(async (req: Request) => {
  const r = await shopOwner({ write: true, needMenu: true });
  if (r.error) return r.error;
  const body = (await req.json().catch(() => null)) as { target?: unknown; menuItemId?: unknown } | null;
  const t = parseTarget(body?.target, body?.menuItemId);
  if (!t) return fail(400, "Say which photo to remove.");
  const cur = await currentPath(r.vendor.vendor_id, t);
  if (!cur.ok) return fail(404, "That dish is not on your menu.");
  await save(r.vendor.vendor_id, t, null);
  await removeImage(cur.path);
  return NextResponse.json({ ok: true });
});
