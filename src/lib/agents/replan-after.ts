import "server-only";
import { after } from "next/server";
import { replanForItem } from "./meal-service";
import { vendorById } from "../data/nearby";
import type { NudgeAnswerResult } from "../data/nudges";

/** After the response is sent, re-plan the affected meals of every eater who had a sold-out dish today. */
export async function replanAfterSoldOut(vendorId: string, r: NudgeAnswerResult): Promise<number> {
  if (!r.soldOutItemId || !r.affectedEaters.length) return 0;
  const vendor = await vendorById(vendorId);
  const change = `${r.soldOutName} is sold out today at ${vendor?.business_name ?? "the vendor"}.`;
  const itemId = r.soldOutItemId;
  after(async () => {
    for (const eater of r.affectedEaters) {
      try {
        await replanForItem(eater, itemId, change);
      } catch (e) {
        console.error("[replan]", eater, e);
      }
    }
  });
  return r.affectedEaters.length;
}
