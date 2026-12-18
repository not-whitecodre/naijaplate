// Upload catalogue photos. Put image files in a folder named by dish id (for example d01.jpg, d13.webp),
// then run:  npx tsx --env-file=.env.local scripts/upload-dish-images.mts ./path/to/folder
// Each file is stored in the public bucket and set as that dish's default photo.
import { readdirSync, readFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const dir = process.argv[2];
if (!dir) throw new Error("Give the folder of photos.");
const bucket = process.env.SUPABASE_STORAGE_BUCKET ?? "naijaplate-images";
const c = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
const mime: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

for (const file of readdirSync(dir)) {
  const ext = extname(file).toLowerCase();
  const dishId = basename(file, extname(file));
  if (!mime[ext]) continue;
  const { data: dish } = await c.from("dishes").select("dish_id").eq("dish_id", dishId).limit(1);
  if (!dish?.length) {
    console.log("skip (no such dish id):", file);
    continue;
  }
  const path = `dishes/${dishId}${ext === ".jpeg" ? ".jpg" : ext}`;
  const { error } = await c.storage.from(bucket).upload(path, readFileSync(join(dir, file)), { contentType: mime[ext], upsert: true, cacheControl: "31536000" });
  if (error) {
    console.log("FAILED", file, error.message);
    continue;
  }
  await c.from("dishes").update({ image_path: path }).eq("dish_id", dishId);
  console.log("ok", file, "->", path);
}
