import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { MarketView } from "./market-view";

export const metadata: Metadata = {
  title: "Market",
  description: "Food vendors around Ilorin and what they have today, with prices.",
};

export default function MarketPage() {
  return (
    <AppShell width="wide">
      <MarketView />
    </AppShell>
  );
}
