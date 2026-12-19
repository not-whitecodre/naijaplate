import type { Metadata } from "next";
import { PRIVATE } from "@/components/seo";
import { AppShell } from "@/components/app-shell";
import { ProfileView } from "./profile-view";

export const metadata: Metadata = { robots: PRIVATE, title: "Your settings" };

export default function ProfilePage() {
  return (
    <AppShell role="eater" width="store">
      <ProfileView />
    </AppShell>
  );
}
