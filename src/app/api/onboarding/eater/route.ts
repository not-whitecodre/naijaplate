import { after, NextResponse } from "next/server";
import { todayPlan } from "@/lib/agents/meal-service";
import { z } from "zod";
import { db, must } from "@/lib/db";
import { fail, handle } from "@/lib/http";
import { getSessionUser, sessionUserById } from "@/lib/session";
import { AVOID_TAGS, type AvoidTag, type EaterProfileView, type MealSlot } from "@/lib/contract";
import { AvoidOtherSchema } from "@/lib/avoid";

const Slot = z.enum(["breakfast", "lunch", "dinner", "snack"]);
const Body = z
  .object({
    areaId: z.string().min(1).max(40),
    landmark: z.string().trim().max(120).nullish(),
    budgetNgn: z.number().int().min(300).max(100_000),
    mealSlots: z.array(Slot).min(1).max(4),
    homeCooking: z.enum(["never", "sometimes", "often"]),
    homeCookSlots: z.array(Slot).max(4),
    avoidTags: z.array(z.enum(AVOID_TAGS)).max(AVOID_TAGS.length),
    avoidOther: AvoidOtherSchema.default([]),
    activityLevel: z.enum(["light", "moderate", "heavy"]).optional(),
  })
  .refine((b) => b.homeCookSlots.every((s) => b.mealSlots.includes(s)), { message: "Home cooking meals must be meals you eat." });

/** Save the eater's profile (create or update). The first plan is made by GET /api/plan/today. */
export const maxDuration = 120;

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
        avoid_other: b.avoidOther,
        activity_level: b.activityLevel ?? "moderate",
        updated_at: new Date().toISOString(),
      }),
  );
  // First plan starts now, so it is usually ready when they reach /plan. Existing plans are kept as they are.
  after(async () => {
    try {
      await todayPlan(user.userId, { trigger: "onboarding" });
    } catch (e) {
      console.error("[onboarding plan]", e);
    }
  });
  return NextResponse.json(await sessionUserById(user.userId));
});

/** The eater's own profile, for the profile screen. Sample accounts can read theirs. */
export const GET = handle(async () => {
  const user = await getSessionUser();
  if (!user) return fail(401, "Sign in first.");
  if (user.role !== "eater") return fail(403, "This is for eaters.");
  const rows = must(
    await db()
      .from("eater_profiles")
      .select("area_id, landmark_text, daily_budget_ngn, meal_slots, home_cooking, home_cook_slots, avoid_tags, avoid_other, activity_level, areas(name)")
      .eq("user_id", user.userId)
      .limit(1),
  ) as unknown as {
    area_id: string; landmark_text: string | null; daily_budget_ngn: number; meal_slots: MealSlot[]; home_cooking: EaterProfileView["homeCooking"];
    home_cook_slots: MealSlot[]; avoid_tags: AvoidTag[]; avoid_other: string[] | null; activity_level: EaterProfileView["activityLevel"]; areas: { name: string } | { name: string }[] | null;
  }[];
  const p = rows[0];
  if (!p) return fail(404, "No profile yet.");
  const area = Array.isArray(p.areas) ? p.areas[0] : p.areas;
  const view: EaterProfileView = {
    areaId: p.area_id, areaName: area?.name ?? "", landmark: p.landmark_text, budgetNgn: p.daily_budget_ngn, mealSlots: p.meal_slots,
    homeCooking: p.home_cooking, homeCookSlots: p.home_cook_slots, avoidTags: p.avoid_tags, avoidOther: p.avoid_other ?? [], activityLevel: p.activity_level,
  };
  return NextResponse.json(view);
});
