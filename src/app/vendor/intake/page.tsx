import type { Metadata } from "next";
import { AccountControl } from "@/components/account-control";
import { AppHeader } from "@/components/brand";
import { QuietFooter } from "@/components/quiet-footer";
import { IntakeFlow } from "./intake-flow";

export const metadata: Metadata = { title: "Set up your shop" };

export default function IntakePage() {
  return (
    <>
      <AppHeader role="vendor" right={<AccountControl />} width="max-w-md" />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-6 pb-16">
        <IntakeFlow />
      </main>
      <QuietFooter sample={false} className="max-w-md" />
    </>
  );
}
