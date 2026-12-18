import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { VendorOverviewView } from "./vendor-overview";

export const metadata: Metadata = { title: "Today at your shop" };

export default function VendorPage() {
  return (
    <AppShell role="vendor" width="wide">
      <VendorOverviewView />
    </AppShell>
  );
}
