import { OG_SIZE, OG_TYPE, ogCard } from "@/components/og/og-card";

export const alt = "NaijaPlate: a simple tool for food vendors, and balanced meals for the people who eat from them. In Ilorin, for vendors, eaters and suppliers.";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default function Image() {
  return ogCard({ headline: "A simple tool for food vendors", sub: "And balanced meals for the people who eat from them, in Ilorin." });
}
