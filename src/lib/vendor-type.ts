// What kind of place a vendor is. Four named types, or "other" with the vendor's own short word.
// Pure code, shared by the browser and the server.

import { z } from "zod";
import type { VendorType } from "./contract";

/** The vendor's own word for their kind of place: short, letters only. */
export const VendorTypeOther = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z][a-z' -]{1,29}$/, "Use a short word or two, like buka or amala spot.");

/** What eaters read: the vendor's own word when they gave one, otherwise the type. "other" with no word has no label. */
export function typeLabel(type: string, other?: string | null): string {
  if (type === "other") return other?.trim() || "";
  return type;
}

export const isOtherType = (t: VendorType | null) => t === "other";
