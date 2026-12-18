import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { ProfileView } from "./profile-view";

export const metadata: Metadata = { title: "Your settings" };

export default function ProfilePage() {
  return (
    <AppShell role="eater" width="medium">
      <ProfileView />
    </AppShell>
  );
}
