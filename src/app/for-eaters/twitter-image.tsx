import { OG_SIZE, OG_TYPE, ogCard } from "@/components/og/og-card";

export const alt = "NaijaPlate for eaters: today's meals planned within your budget, from food vendors near you, every choice explained.";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default function Image() {
  return ogCard({ headline: "Today's meals, planned within your budget", sub: "From food vendors near you in Ilorin, balanced with Nigeria's food guide. Every choice explained.", kicker: "For eaters", focus: "eater" });
}
