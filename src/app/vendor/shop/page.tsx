import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { ShopForm } from "./shop-form";

export const metadata: Metadata = { title: "Shop details" };

export default function ShopPage() {
  return (
    <AppShell role="vendor" width="medium">
      <ShopForm />
    </AppShell>
  );
}
