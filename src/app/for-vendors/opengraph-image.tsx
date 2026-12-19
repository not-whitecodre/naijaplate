import { OG_SIZE, OG_TYPE, ogCard } from "@/components/og/og-card";

export const alt = "NaijaPlate for vendors: type your menu the way you say it and keep it true with one tap.";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default function Image() {
  return ogCard({ headline: "Put your stall in front of people nearby", sub: "Type your menu the way you say it. Keep it true with one tap.", kicker: "For vendors", focus: "vendor" });
}
