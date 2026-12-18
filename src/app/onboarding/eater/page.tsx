import type { Metadata } from "next";
import { AppHeader } from "@/components/brand";
import { QuietFooter } from "@/components/quiet-footer";
import { EaterOnboardingFlow } from "./eater-onboarding";

export const metadata: Metadata = { title: "Set up" };

export default function EaterOnboardingPage() {
  return (
    <>
      <AppHeader role="eater" width="max-w-md" />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-8 pb-16">
        <EaterOnboardingFlow />
      </main>
      <QuietFooter sample={false} className="max-w-md" />
    </>
  );
}
