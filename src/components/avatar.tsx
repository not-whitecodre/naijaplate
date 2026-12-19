"use client";

import { cx } from "@/components/cx";
import { readJson } from "@/components/session";

const initial = (name: string) => name.trim().charAt(0).toUpperCase() || "?";

/** The person's photo in a circle, or their initial. Fixed size, so nothing shifts when it loads. */
export function Avatar({ name, url, size = 36, className }: { name: string; url?: string | null; size?: number; className?: string }) {
  const box = cx("grid shrink-0 place-items-center overflow-hidden rounded-full bg-primary-tint font-semibold text-primary", className);
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt="" width={size} height={size} style={{ width: size, height: size }} className={cx(box, "object-cover")} />
    );
  }
  return (
    <span aria-hidden className={box} style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}>
      {initial(name)}
    </span>
  );
}

/** Centre-crop to a square, at most 512 px, WebP if the browser can (keeps transparency), else JPEG. */
async function square(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file; // e.g. HEIC: the server answers 415 with plain words
  const side = Math.min(bitmap.width, bitmap.height);
  const out = Math.min(512, side);
  const canvas = document.createElement("canvas");
  canvas.width = out;
  canvas.height = out;
  canvas
    .getContext("2d")
    ?.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, out, out);
  bitmap.close();
  const blob = (type: string) => new Promise<Blob | null>((ok) => canvas.toBlob(ok, type, 0.85));
  const webp = await blob("image/webp");
  return (webp && webp.type === "image/webp" ? webp : await blob("image/jpeg")) ?? file;
}

export async function uploadAvatar(file: File): Promise<string> {
  const small = await square(file);
  const name = small.type === "image/webp" ? "avatar.webp" : small.type === "image/jpeg" ? "avatar.jpg" : file.name;
  const form = new FormData();
  form.append("file", small, name);
  const res = await fetch("/api/account/avatar", { method: "POST", body: form }).then((r) => readJson<{ url: string }>(r));
  return res.url;
}

export async function removeAvatar(): Promise<void> {
  await fetch("/api/account/avatar", { method: "DELETE" }).then((r) => readJson<{ ok: true }>(r));
}
