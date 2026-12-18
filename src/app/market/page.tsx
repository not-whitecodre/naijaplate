import type { Metadata } from "next";
import { MarketFrame } from "./market-view";

export const metadata: Metadata = {
  title: "Market",
  description: "Food vendors around Ilorin and what they have today, with prices.",
};

export default function MarketPage() {
  return <MarketFrame />;
}
