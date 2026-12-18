import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, handle } from "@/lib/http";
import { intakeUser } from "@/lib/intake-guard";
import { startIntake, stateOf, vendorForOwner } from "@/lib/data/intake";

const Body = z.object({ businessName: z.string().trim().min(2, "Please type your business name.").max(80) });

export const POST = handle(async (req: Request) => {
  const r = await intakeUser();
  if (r.error) return r.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? "Please type your business name.");
  await startIntake(r.user.userId, p.data.businessName);
  return NextResponse.json(stateOf(await vendorForOwner(r.user.userId)));
});
