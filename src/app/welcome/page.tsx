import type { Metadata } from "next";
import { PRIVATE } from "@/components/seo";
import { Suspense } from "react";
import { OnboardingShell } from "@/components/onboarding-shell";
import { WelcomeChoice } from "./welcome-choice";

export const metadata: Metadata = { robots: PRIVATE, title: "Welcome" };

export default function WelcomePage() {
  return (
    <OnboardingShell>
      <Suspense>
        <WelcomeChoice />
      </Suspense>
    </OnboardingShell>
  );
}
