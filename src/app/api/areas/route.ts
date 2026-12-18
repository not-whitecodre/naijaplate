import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { handle } from "@/lib/http";
import type { Area } from "@/lib/contract";

export const GET = handle(async () => {
  const rows = must(await db().from("areas").select("area_id, name").order("name")) as { area_id: string; name: string }[];
  return NextResponse.json(rows.map((r): Area => ({ areaId: r.area_id, name: r.name })));
});
