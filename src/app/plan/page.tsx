import type { Metadata } from "next";
import { AppHeader } from "@/components/brand";
import { AccountControl } from "@/components/account-control";
import { PlanView } from "./plan-view";

export const metadata: Metadata = { title: "Today's plan" };

export default function PlanPage() {
  return (
    <>
      <AppHeader role="eater" right={<AccountControl />} />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pt-8 pb-16">
        <PlanView />
      </main>
    </>
  );
}
