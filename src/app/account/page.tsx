import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { AccountScreen } from "./account-view";

export const metadata: Metadata = { title: "Your account" };

export default function AccountPage() {
  return (
    <AppShell width="narrow">
      <AccountScreen />
    </AppShell>
  );
}
