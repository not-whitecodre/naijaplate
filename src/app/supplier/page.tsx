import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { PriceList } from "./price-list";

export const metadata: Metadata = { title: "Your price list" };

export default function SupplierPage() {
  return (
    <AppShell role="supplier" width="narrow">
      <PriceList />
    </AppShell>
  );
}
