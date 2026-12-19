import { NextResponse } from "next/server";
import { accountFor } from "@/lib/account";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";
import { imageUrl, removeImage, storeImage } from "@/lib/storage";
import { tooManyRecentCalls } from "@/lib/throttle";

// A person's own profile photo. Real accounts only. JPG, PNG or WebP, up to 3 MB. A new photo replaces the old one.
// It is shown only to the person themselves (sidebar and account page), never to vendors or other eaters.

async function currentPath(userId: string): Promise<string | null> {
  const r = must(await db().from("users").select("avatar_path").eq("user_id", userId).limit(1)) as { avatar_path: string | null }[];
  return r[0]?.avatar_path ?? null;
}

export const POST = handle(async (req: Request) => {
  const a = await accountFor();
  if (!a) return fail(401, "Sign in first.");
  if (!a.real) return fail(403, "Sample accounts can't be changed.");
  if (tooManyRecentCalls(`avatar:${a.userId}`, 10, 10)) return fail(429, "Too many photo changes. Please wait a few minutes.");
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return fail(400, "Choose a photo first.");
  const old = await currentPath(a.userId);
  const stored = await storeImage(file, `avatars/${a.userId}`);
  if ("error" in stored) return fail(stored.status, stored.error);
  must(await db().from("users").update({ avatar_path: stored.path }).eq("user_id", a.userId));
  await removeImage(old);
  return NextResponse.json({ url: imageUrl(stored.path) });
});

export const DELETE = handle(async () => {
  const a = await accountFor();
  if (!a) return fail(401, "Sign in first.");
  if (!a.real) return fail(403, "Sample accounts can't be changed.");
  const old = await currentPath(a.userId);
  must(await db().from("users").update({ avatar_path: null }).eq("user_id", a.userId));
  await removeImage(old);
  return NextResponse.json({ ok: true });
});
