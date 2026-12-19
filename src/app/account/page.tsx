import type { Metadata } from "next";
import { PRIVATE } from "@/components/seo";
import { AppShell } from "@/components/app-shell";
import { AccountScreen } from "./account-view";

export const metadata: Metadata = { robots: PRIVATE, title: "Your account" };

export default function AccountPage() {
  return (
    <AppShell width="narrow">
      <AccountScreen />
    </AppShell>
  );
}
