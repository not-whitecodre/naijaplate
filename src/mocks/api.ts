"use client";

/*
  Calls whose backend routes are not live yet. Flip a flag to true when
  Session A says the route is live; the mock branch then goes unused.
*/

import type { EaterOnboarding, IntakeConfirm, IntakeReadBack, IntakeState, Role, SessionUser, VendorType } from "@/lib/contract";
import { postJson, readJson } from "@/components/session";
import { intakeReadBack } from "@/mocks/fixtures";

export const LIVE = {
  onboardingRole: true,
  onboardingEater: true,
  intake: true,
  availability: true,
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const mockUser = (patch: Partial<SessionUser>): SessionUser => ({
  userId: "mock-user",
  role: null,
  displayName: "New person",
  isSample: false,
  needsOnboarding: true,
  ...patch,
});

export async function chooseRole(role: Exclude<Role, "admin">): Promise<SessionUser> {
  if (LIVE.onboardingRole) return postJson<SessionUser>("/api/onboarding/role", { role });
  await wait(500);
  return mockUser({ role });
}

export async function saveEaterOnboarding(data: EaterOnboarding): Promise<SessionUser> {
  if (LIVE.onboardingEater) return postJson<SessionUser>("/api/onboarding/eater", data);
  await wait(700);
  console.info("[mock] POST /api/onboarding/eater", data);
  return mockUser({ role: "eater", needsOnboarding: false });
}

/* ---------- Vendor intake ---------- */

let mockIntake: IntakeState = {
  step: "start",
  vendorId: null,
  businessName: null,
  areaId: null,
  landmark: null,
  vendorType: null,
  vendorTypeOther: null,
  openDays: [],
  openFrom: null,
  openTo: null,
  menuCount: 0,
};

const patchIntake = async (patch: Partial<IntakeState>) => {
  await wait(400);
  mockIntake = { ...mockIntake, ...patch };
  return mockIntake;
};

export const intakeApi = {
  async get(): Promise<IntakeState> {
    if (LIVE.intake) return fetch("/api/intake", { cache: "no-store" }).then((r) => readJson<IntakeState>(r));
    return patchIntake({});
  },
  start(businessName: string): Promise<IntakeState> {
    if (LIVE.intake) return postJson("/api/intake/start", { businessName });
    return patchIntake({ businessName, vendorId: "mock-vendor", step: "location" });
  },
  location(areaId: string, landmark: string | null): Promise<IntakeState> {
    if (LIVE.intake) return postJson("/api/intake/location", { areaId, landmark });
    return patchIntake({ areaId, landmark, step: "details" });
  },
  details(d: { vendorType: VendorType; vendorTypeOther?: string | null; openDays: string[]; openFrom: string; openTo: string }): Promise<IntakeState> {
    if (LIVE.intake) return postJson("/api/intake/details", d);
    return patchIntake({ ...d, step: "menu" });
  },
  async menu(text: string): Promise<IntakeReadBack> {
    if (LIVE.intake) return postJson("/api/intake/menu", { text });
    await wait(2500);
    if (/offline/i.test(text)) return { status: "offline", sayBack: "", items: [], questions: [], unclear: [] };
    return intakeReadBack;
  },
  async confirm(body: IntakeConfirm): Promise<IntakeState> {
    if (LIVE.intake) return postJson("/api/intake/confirm", body);
    console.info("[mock] POST /api/intake/confirm", body);
    return patchIntake({ step: "done", menuCount: body.items.length });
  },
};

/* ---------- Today's availability (vendor) ---------- */

export async function setAvailability(menuItemId: string, available: boolean): Promise<{ ok: true; eatersReplanned: number }> {
  if (LIVE.availability) return postJson("/api/vendor/availability", { menuItemId, available });
  await wait(500);
  return { ok: true, eatersReplanned: available ? 0 : 1 };
}
