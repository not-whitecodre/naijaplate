import type { Metadata } from "next";
import { AccountControl } from "@/components/account-control";
import { AppHeader } from "@/components/brand";
import { ProfileView } from "./profile-view";

export const metadata: Metadata = { title: "Your settings" };

export default function ProfilePage() {
  return (
    <>
      <AppHeader role="eater" right={<AccountControl />} />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pt-6 pb-10">
        <ProfileView />
      </main>
    </>
  );
}
