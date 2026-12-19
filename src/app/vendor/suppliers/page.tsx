import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { SuppliersView } from "./suppliers-view";

export const metadata: Metadata = { title: "Suppliers near you" };

export default function SuppliersPage() {
  return (
    <AppShell role="vendor" width="medium">
      <SuppliersView />
    </AppShell>
  );
}
