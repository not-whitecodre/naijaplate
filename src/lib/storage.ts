import "server-only";
import { db } from "./db";

/** The public storage bucket for shop and dish photos (Supabase Storage). */
export const BUCKET = process.env.SUPABASE_STORAGE_BUCKET ?? "naijaplate-images";

/** Public URL of a stored image, or null when there is none. The bucket must be public. */
export function imageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const base = process.env.SUPABASE_URL;
  return base ? `${base}/storage/v1/object/public/${BUCKET}/${path}` : null;
}

const MAX_BYTES = 3 * 1024 * 1024;

/** Detect the real type from the first bytes, not from what the browser claims. */
export function sniffImage(bytes: Uint8Array): { ext: "jpg" | "png" | "webp"; mime: string } | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { ext: "png", mime: "image/png" };
  const riff = String.fromCharCode(...bytes.slice(0, 4));
  const webp = String.fromCharCode(...bytes.slice(8, 12));
  if (riff === "RIFF" && webp === "WEBP") return { ext: "webp", mime: "image/webp" };
  return null;
}

export type UploadResult = { path: string } | { error: string; status: number };

/** Validate and store an image under `folder`. The file name is random, so old photos are never overwritten in place. */
export async function storeImage(file: File, folder: string): Promise<UploadResult> {
  if (file.size === 0) return { error: "Choose a photo first.", status: 400 };
  if (file.size > MAX_BYTES) return { error: "That photo is too big. Keep it under 3 MB.", status: 413 };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) return { error: "Use a JPG, PNG or WebP photo.", status: 415 };
  const path = `${folder}/${crypto.randomUUID()}.${kind.ext}`;
  const { error } = await db().storage.from(BUCKET).upload(path, bytes, { contentType: kind.mime, cacheControl: "31536000", upsert: false });
  if (error) {
    console.error("[storage]", error.message);
    return { error: "We couldn't save that photo. Please try again.", status: 502 };
  }
  return { path };
}

export async function removeImage(path: string | null | undefined): Promise<void> {
  if (!path) return;
  const { error } = await db().storage.from(BUCKET).remove([path]);
  if (error) console.error("[storage remove]", error.message);
}
