import type { Metadata } from "next";
import { OnboardingShell } from "@/components/onboarding-shell";
import { SupplierSetup } from "./supplier-setup";

export const metadata: Metadata = { title: "Set up your supplies" };

export default function SupplierSetupPage() {
  return (
    <OnboardingShell role="supplier">
      <SupplierSetup />
    </OnboardingShell>
  );
}
