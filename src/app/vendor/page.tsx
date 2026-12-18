import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { VendorQuestions } from "./vendor-questions";

export const metadata: Metadata = { title: "Today's questions" };

export default function VendorPage() {
  return (
    <AppShell role="vendor" width="medium">
      <VendorQuestions />
    </AppShell>
  );
}
