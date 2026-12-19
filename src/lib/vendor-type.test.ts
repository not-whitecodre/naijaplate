import { describe, expect, it } from "vitest";
import { typeLabel, VendorTypeOther } from "./vendor-type";

describe("vendor type", () => {
  it("shows the vendor's own word for other", () => {
    expect(typeLabel("other", "amala spot")).toBe("amala spot");
    expect(typeLabel("other", null)).toBe("");
    expect(typeLabel("canteen", "ignored")).toBe("canteen");
  });
  it("accepts short words only", () => {
    expect(VendorTypeOther.parse(" Buka ")).toBe("buka");
    expect(VendorTypeOther.safeParse("a").success).toBe(false);
    expect(VendorTypeOther.safeParse("call me on 0801234567 for orders").success).toBe(false);
  });
});
