"use client";

/*
  Calls whose backend routes are not live yet. Flip a flag to true when
  Session A says the route is live; the mock branch then goes unused.
*/

import type { EaterOnboarding, Role, SessionUser } from "@/lib/contract";
import { postJson } from "@/components/session";

export const LIVE = {
  onboardingRole: false,
  onboardingEater: false,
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
