/* eslint-disable @next/next/no-img-element -- vendor photos come from our storage at any size (see vendor-photo.tsx) */
"use client";

import { useState } from "react";
import { Dialog } from "@/components/dialog";
import { cx } from "@/components/cx";
import { DishPhoto } from "@/components/vendor-photo";

/*
  A dish photo is the proof the food is real, so when there is one it shows
  bigger and opens full width on tap. Placeholders stay small and aren't tappable.
*/
export function DishPhotoZoom({ url, name, className, bigClassName }: { url?: string | null; name: string; className: string; bigClassName: string }) {
  const [open, setOpen] = useState(false);
  if (!url) return <DishPhoto url={null} name={name} className={className} />;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`See the photo of ${name}`}
        className={cx("relative shrink-0 overflow-hidden rounded-card bg-canvas", bigClassName)}
      >
        <img src={url} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      </button>
      {open && (
        <Dialog title={name} onClose={() => setOpen(false)}>
          <img src={url} alt={`Photo of ${name}`} className="max-h-[70svh] w-full rounded-control bg-canvas object-contain" />
        </Dialog>
      )}
    </>
  );
}
