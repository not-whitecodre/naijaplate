import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { SupplierEnquiries } from "./supplier-enquiries";

export const metadata: Metadata = { title: "Enquiries" };

export default function SupplierEnquiriesPage() {
  return (
    <AppShell role="supplier" width="narrow">
      <SupplierEnquiries />
    </AppShell>
  );
}
