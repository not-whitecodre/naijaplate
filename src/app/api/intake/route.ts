import { NextResponse } from "next/server";
import { handle } from "@/lib/http";
import { intakeUser } from "@/lib/intake-guard";
import { stateOf } from "@/lib/data/intake";

export const GET = handle(async () => {
  const r = await intakeUser();
  if (r.error) return r.error;
  return NextResponse.json(stateOf(r.vendor));
});
