import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { PlanView } from "./plan-view";

export const metadata: Metadata = { title: "Today's plan" };

export default function PlanPage() {
  return (
    <AppShell role="eater" width="wide">
      <PlanView />
    </AppShell>
  );
}
