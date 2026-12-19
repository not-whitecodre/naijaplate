import { OG_SIZE, OG_TYPE, ogCard } from "@/components/og/og-card";

export const alt = "NaijaPlate for suppliers: a price list food vendors near you can find, and one-tap answers to their enquiries.";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default function Image() {
  return ogCard({ headline: "Sell ingredients to food vendors near you", sub: "A price list with an In stock switch, and one-tap answers to vendors' enquiries.", kicker: "For suppliers", focus: "supplier" });
}
