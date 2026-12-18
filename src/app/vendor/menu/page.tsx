import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { MenuManager } from "./menu-manager";

export const metadata: Metadata = { title: "Your menu" };

export default function VendorMenuPage() {
  return (
    <AppShell role="vendor" width="wide">
      <MenuManager />
    </AppShell>
  );
}
