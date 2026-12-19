import { NextResponse } from "next/server";
import { fail, handle } from "@/lib/http";
import { vendorForAi } from "@/lib/vendor-ai-guard";
import { sniffImage } from "@/lib/storage";
import { BUSY, tooManyRecentCalls } from "@/lib/throttle";
import { readMenuPhoto } from "@/lib/agents/vendor-helpers";
import { getModelClient, ModelOfflineError, ModelShapeError } from "@/lib/model";
import type { MenuPhotoResult } from "@/lib/contract";

export const maxDuration = 90;
const MAX_BYTES = 4 * 1024 * 1024;

/** Read a photo of a menu into text. The photo is sent to the model and is not stored. The vendor edits the text, then uses the normal read-back. */
export const POST = handle(async (req: Request) => {
  const r = await vendorForAi({ budget: true });
  if (r.error) return r.error;
  if (tooManyRecentCalls(`menu-photo:${r.user.userId}`, 10, 10)) return fail(429, BUSY);
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || file.size === 0) return fail(400, "Choose a photo of your menu first.");
  if (file.size > MAX_BYTES) return fail(413, "That photo is too big. Try again with a smaller one.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) return fail(415, "Use a JPG, PNG or WebP photo.");
  const dataUrl = `data:${kind.mime};base64,${Buffer.from(bytes).toString("base64")}`;
  try {
    const { text } = await readMenuPhoto(getModelClient(), dataUrl);
    const out: MenuPhotoResult = text ? { status: "ok", text } : { status: "unreadable" };
    return NextResponse.json(out);
  } catch (e) {
    if (e instanceof ModelOfflineError || e instanceof ModelShapeError) {
      console.error("[menu-photo]", (e as Error).message);
      const out: MenuPhotoResult = { status: "offline" };
      return NextResponse.json(out);
    }
    throw e;
  }
});
