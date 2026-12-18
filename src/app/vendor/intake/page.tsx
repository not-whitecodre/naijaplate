import type { Metadata } from "next";
import { OnboardingShell } from "@/components/onboarding-shell";
import { IntakeFlow } from "./intake-flow";

export const metadata: Metadata = { title: "Set up your shop" };

export default function IntakePage() {
  return (
    <OnboardingShell role="vendor">
      <IntakeFlow />
    </OnboardingShell>
  );
}
