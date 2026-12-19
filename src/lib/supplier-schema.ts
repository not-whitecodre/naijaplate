import { z } from "zod";

export const ItemInput = z.object({
  name: z.string().trim().min(2, "Give the item a name.").max(60, "Keep the name under 60 letters."),
  unit: z.string().trim().min(1, "Say how it is sold, for example 50 kg bag.").max(30, "Keep the unit under 30 letters."),
  priceNgn: z.number({ error: "Enter the price in naira." }).int("Use whole naira.").min(1, "Enter the price in naira.").max(100_000_000, "That price is too high."),
});

export const BusinessInput = z.object({
  businessName: z.string().trim().min(2, "Give your business a name.").max(80, "Keep the name under 80 letters."),
  areaId: z.string().min(1, "Choose your area.").max(40),
  landmark: z.string().trim().max(120).nullish(),
  description: z.string().trim().max(140, "Keep it under 140 letters.").nullish(),
});
