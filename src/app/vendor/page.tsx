import type { Metadata } from "next";
import { AccountControl } from "@/components/account-control";
import { AppHeader } from "@/components/brand";
import { VendorQuestions } from "./vendor-questions";

export const metadata: Metadata = { title: "Today's questions" };

export default function VendorPage() {
  return (
    <>
      <AppHeader role="vendor" right={<AccountControl />} />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-8 pb-16">
        <VendorQuestions />
      </main>
    </>
  );
}
