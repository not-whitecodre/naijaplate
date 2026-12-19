import { OG_SIZE, OG_TYPE, ogCard } from "@/components/og/og-card";

export const alt = "NaijaPlate: balanced meals on your budget, from vendors near you. AI meal planning for Ilorin, for eaters, vendors and suppliers.";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default function Image() {
  return ogCard({ headline: "Balanced meals on your budget, from vendors near you", sub: "AI meal planning for Ilorin. For eaters, vendors and suppliers." });
}
