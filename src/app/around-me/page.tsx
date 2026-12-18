import type { Metadata } from "next";
import { AccountControl } from "@/components/account-control";
import { AppHeader } from "@/components/brand";
import { AroundMeView } from "./around-me-view";

export const metadata: Metadata = { title: "Around me" };

export default function AroundMePage() {
  return (
    <>
      <AppHeader role="eater" right={<AccountControl />} />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pt-6 pb-16">
        <AroundMeView />
      </main>
    </>
  );
}
