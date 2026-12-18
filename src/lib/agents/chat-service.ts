import "server-only";
import { db, must } from "../db";
import { getModelClient, ModelOfflineError, ModelShapeError } from "../model";
import { currentPlan, eaterProfile, loadMealContext, recordRun } from "../data/plans";
import { replanSlots } from "./meal-service";
import { answerQuestion } from "./chat";
import { lagosToday } from "../time";
import type { ChatLine, ChatReply, MealSlot } from "../contract";

function startOfLagosDay(): string {
  return new Date(`${lagosToday()}T00:00:00+01:00`).toISOString();
}

export async function todaysChat(userId: string): Promise<ChatLine[]> {
  const rows = must(
    await db()
      .from("chat_messages")
      .select("sender, text, created_at")
      .eq("user_id", userId)
      .gte("created_at", startOfLagosDay())
      .order("created_at")
      .limit(60),
  ) as { sender: "eater" | "agent"; text: string; created_at: string }[];
  return rows.map((r) => ({ sender: r.sender, text: r.text, createdAt: r.created_at }));
}

async function say(userId: string, sender: "eater" | "agent", text: string, planId: string | null) {
  must(await db().from("chat_messages").insert({ user_id: userId, sender, text, plan_id: planId }));
}

const OFFLINE = "The meal agent is offline right now, so I can't answer. Your plan is unchanged. Please try again in a little while.";

export async function ask(userId: string, question: string): Promise<ChatReply> {
  const profile = await eaterProfile(userId);
  const plan = await currentPlan(userId);
  if (!profile || !plan) return { status: "ok", reply: "There is no plan for today yet. Make one first, then ask me about it.", plan: null };

  const history = await todaysChat(userId);
  if (history.filter((m) => m.sender === "eater").length >= 25)
    return { status: "ok", reply: "That's all the questions I can take today. Your plan is still here, and you can ask again tomorrow.", plan: null };
  await say(userId, "eater", question, plan.planId);
  const startedAt = new Date();
  try {
    const client = getModelClient();
    const ctx = await loadMealContext(profile);
    const r = await answerQuestion(client, {
      ctx,
      plan,
      history,
      question,
      changeMeals: async (slots: MealSlot[], request: string) => {
        const res = await replanSlots(userId, slots, `The person asked: "${request}"`, "eater_chat");
        if (!res || res.status !== "ok") return { ok: false, summary: "The planner could not make that change, so the plan is unchanged." };
        const changed = res.plan.meals.filter((m) => slots.includes(m.slot));
        return {
          ok: true,
          summary: changed.map((m) => `${m.slot}: ${m.items.map((i) => i.name).join(" + ")} from ${m.vendorName ?? "home cooking"}, ₦${m.costNgn}. ${m.changeNote ?? ""}`).join("\n") + `\nNew total ₦${res.plan.totalCostNgn} of ₦${res.plan.budgetNgn}.`,
        };
      },
    });
    await recordRun({
      userId,
      trigger: "eater_question",
      outcome: r.reply ? "ok" : "failed",
      run: { saved: null, steps: r.run.steps, model: r.run.model, tokens: r.run.tokens, ms: r.run.ms, revisions: 0, finalText: r.reply },
      error: r.reply ? undefined : "No answer.",
      startedAt,
    });
    const reply = r.reply || "Sorry, I couldn't answer that just now. Please ask again.";
    const after = r.changed ? await currentPlan(userId) : null;
    await say(userId, "agent", reply, after?.planId ?? plan.planId);
    return { status: "ok", reply, plan: after };
  } catch (e) {
    if (!(e instanceof ModelOfflineError || e instanceof ModelShapeError)) throw e;
    console.error("[chat]", (e as Error).message);
    await recordRun({ userId, trigger: "eater_question", outcome: "offline", error: (e as Error).message, startedAt }).catch(() => undefined);
    return { status: "offline", reply: OFFLINE, plan: null };
  }
}
