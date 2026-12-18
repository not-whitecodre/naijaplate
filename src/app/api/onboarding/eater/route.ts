import { NextResponse } from "next/server";
import { z } from "zod";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";
import { getSessionUser, sessionUserById } from "@/lib/session";

const Slot = z.enum(["breakfast", "lunch", "dinner", "snack"]);
const Body = z
  .object({
    areaId: z.string().min(1).max(40),
    landmark: z.string().trim().max(120).nullish(),
    budgetNgn: z.number().int().min(300).max(100_000),
    mealSlots: z.array(Slot).min(1).max(4),
    homeCooking: z.enum(["never", "sometimes", "often"]),
    homeCookSlots: z.array(Slot).max(4),
    avoidTags: z.array(z.enum(["fish", "egg", "meat", "milk", "groundnut"])).max(5),
    activityLevel: z.enum(["light", "moderate", "heavy"]).optional(),
  })
  .refine((b) => b.homeCookSlots.every((s) => b.mealSlots.includes(s)), { message: "Home cooking meals must be meals you eat." });

/** Save the eater's profile (create or update). The first plan is made by GET /api/plan/today. */
export const POST = handle(async (req: Request) => {
  const user = await getSessionUser();
  if (!user) return fail(401, "Sign in first.");
  if (user.isSample) return fail(403, "Sample accounts can't be changed.");
  if (user.role !== "eater") return fail(403, "This is for eaters.");
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? "Check the answers and try again.");
  const b = parsed.data;
  const area = must(await db().from("areas").select("area_id").eq("area_id", b.areaId).limit(1)) as unknown[];
  if (!area.length) return fail(400, "Unknown area.");
  must(
    await db()
      .from("eater_profiles")
      .upsert({
        user_id: user.userId,
        area_id: b.areaId,
        landmark_text: b.landmark || null,
        location_source: b.landmark ? "landmark" : "area_only",
        daily_budget_ngn: b.budgetNgn,
        meal_slots: b.mealSlots,
        home_cooking: b.homeCooking,
        home_cook_slots: b.homeCooking === "never" ? [] : b.homeCookSlots,
        avoid_tags: b.avoidTags,
        activity_level: b.activityLevel ?? "moderate",
        updated_at: new Date().toISOString(),
      }),
  );
  return NextResponse.json(await sessionUserById(user.userId));
});
