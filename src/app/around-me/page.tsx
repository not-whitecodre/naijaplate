import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { AroundMeView } from "./around-me-view";

export const metadata: Metadata = { title: "Around me" };

export default function AroundMePage() {
  return (
    <AppShell role="eater" width="wide">
      <AroundMeView />
    </AppShell>
  );
}
