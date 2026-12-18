import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { VendorQuestions } from "./vendor-questions";

export const metadata: Metadata = { title: "Questions" };

export default function VendorQuestionsPage() {
  return (
    <AppShell role="vendor" width="narrow">
      <VendorQuestions />
    </AppShell>
  );
}
