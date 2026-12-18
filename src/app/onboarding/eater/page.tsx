import type { Metadata } from "next";
import { OnboardingShell } from "@/components/onboarding-shell";
import { EaterOnboardingFlow } from "./eater-onboarding";

export const metadata: Metadata = { title: "Set up" };

export default function EaterOnboardingPage() {
  return (
    <OnboardingShell role="eater">
      <EaterOnboardingFlow />
    </OnboardingShell>
  );
}
