"use client";

import { useRef, useState } from "react";
import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";
import { readJson, sendJson } from "@/components/session";
import { DishPhoto, VendorCover } from "@/components/vendor-photo";

/*
  Upload a shop cover or a dish photo. The photo is shrunk in the browser
  first (about 1600 px on the long side, quality 0.85), so phone photos
  pass the 3 MB limit. A new photo replaces the old one. Saved at once.
*/

const LONG_SIDE = 1600;

async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file; // let the server say what's wrong with it
  const scale = Math.min(1, LONG_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = (type: string) => new Promise<Blob | null>((ok) => canvas.toBlob(ok, type, 0.85));
  const webp = await blob("image/webp");
  return webp && webp.type === "image/webp" ? webp : ((await blob("image/jpeg")) ?? file);
}

export function PhotoUpload({
  target,
  menuItemId,
  url,
  name,
  type = "other",
  locked,
  onChange,
}: {
  target: "cover" | "dish";
  menuItemId?: string;
  url: string | null | undefined;
  name: string;
  /** Vendor type, for the cover placeholder. */
  type?: string;
  locked?: boolean;
  onChange: (url: string | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"upload" | "remove" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setBusy("upload");
    setError(null);
    try {
      const small = await shrink(file);
      const form = new FormData();
      form.append("target", target);
      if (menuItemId) form.append("menuItemId", menuItemId);
      form.append("file", small, small.type === "image/webp" ? "photo.webp" : small.type === "image/jpeg" ? "photo.jpg" : file.name);
      const res = await fetch("/api/vendor/images", { method: "POST", body: form }).then((r) => readJson<{ url: string }>(r));
      onChange(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "That photo didn't upload. Try again.");
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  async function remove() {
    setBusy("remove");
    setError(null);
    try {
      await sendJson("/api/vendor/images", "DELETE", { target, ...(menuItemId ? { menuItemId } : {}) });
      onChange(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't go through. Try again.");
    } finally {
      setBusy(null);
    }
  }

  const btn = "inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-sm font-medium disabled:opacity-50";

  return (
    <div className={cx("flex gap-4", target === "cover" ? "flex-col" : "items-center")}>
      {target === "cover" ? (
        <VendorCover url={url} type={type} name={name} className={cx("aspect-[3/1] w-full rounded-card", busy === "upload" && "animate-pulse motion-reduce:animate-none")} />
      ) : (
        <DishPhoto url={url} name={name} className={cx("size-20 shrink-0", busy === "upload" && "animate-pulse motion-reduce:animate-none")} />
      )}
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap gap-1">
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
            }}
          />
          <button type="button" disabled={locked || busy !== null} onClick={() => input.current?.click()} className={cx(btn, "-ml-3 text-primary hover:bg-primary-tint")}>
            <Icon name={url ? "refresh" : "plus"} size={16} />
            {busy === "upload" ? "Uploading…" : url ? "Change photo" : "Add a photo"}
            <span className="sr-only"> for {name}</span>
          </button>
          {url && (
            <button type="button" disabled={locked || busy !== null} onClick={() => void remove()} className={cx(btn, "text-danger hover:bg-danger-tint")}>
              <Icon name="x" size={16} />
              {busy === "remove" ? "Removing…" : "Remove"}
              <span className="sr-only"> photo for {name}</span>
            </button>
          )}
        </div>
        <p className="text-[13px] text-muted">JPG, PNG or WebP. Big phone photos are shrunk for you.</p>
        {error && (
          <p role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
