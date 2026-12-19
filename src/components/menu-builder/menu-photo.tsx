"use client";

import { useRef, useState } from "react";
import type { MenuPhotoResult } from "@/lib/contract";
import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";

/*
  "Read from a photo": the vendor photographs a menu board or a written list,
  the agent types it out, and the text lands in the same box as a typed menu.
  Nothing is saved: the usual read-back step is still the gate. The photo is
  shrunk here (1600 px on the long side, JPEG) so it uploads fast on mobile data.
*/

/** Shrinks an image file to at most `max` px on its long side, as JPEG. */
export async function shrinkImage(file: File, max = 1600, quality = 0.85): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.fillStyle = "#fff"; // transparent PNGs become white, not black
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", quality));
}

export function MenuPhotoButton({ onText, disabled, className }: { onText: (text: string) => void; disabled?: boolean; className?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function read(file: File) {
    setBusy(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("file", await shrinkImage(file), "menu.jpg");
      const res = await fetch("/api/vendor/menu-photo", { method: "POST", body });
      if (res.status === 413) return setError("That photo is too large. Try a smaller one, or type your menu.");
      if (res.status === 429) return setError("Too many photos in a short time. Wait a minute, then try again.");
      if (!res.ok) return setError("Couldn't read that photo. Check your connection and try again.");
      const out = (await res.json()) as MenuPhotoResult;
      if (out.status === "ok" && out.text.trim()) return onText(out.text.trim());
      if (out.status === "offline") return setError("The reader is offline right now. Type your menu instead.");
      setError("I couldn't find a menu in that photo. Try a clearer, closer photo, or type it.");
    } catch {
      setError("Couldn't read that photo. Check your connection and try again.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className={cx("flex flex-col items-center gap-2", className)}>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void read(f);
        }}
      />
      <button
        type="button"
        disabled={disabled || busy}
        aria-busy={busy || undefined}
        onClick={() => input.current?.click()}
        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control px-3 text-sm font-medium text-primary hover:bg-primary-tint disabled:opacity-60"
      >
        <Icon name={busy ? "refresh" : "camera"} size={16} className={busy ? "animate-spin motion-reduce:animate-none" : ""} />
        {busy ? "Reading your menu…" : "Read from a photo"}
      </button>
      <div aria-live="polite" className="empty:hidden">
        {busy && <p className="text-center text-[13px] text-muted">This can take up to 20 seconds.</p>}
        {error && (
          <p role="alert" className="text-center text-sm font-medium text-danger">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
