import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { handle } from "@/lib/http";

export const GET = handle(async () => {
  let dbOk = false;
  try {
    const { error } = await db().from("areas").select("area_id", { head: true, count: "exact" });
    dbOk = !error;
  } catch {
    dbOk = false;
  }
  const model = Boolean(process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_MODEL);
  return NextResponse.json({ ok: true, db: dbOk, modelConfigured: model });
});
