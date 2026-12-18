import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingCard } from "@/components/ui/skeleton";
import { VendorFrame } from "./vendor-detail";

export const metadata: Metadata = { title: "Vendor" };

// The id is read in the browser (useParams), so this page stays a static
// shell under Cache Components; the data comes from GET /api/vendors/[id].
// The frame reads the URL, which on a dynamic route must sit inside Suspense.
export default function VendorPage() {
  return (
    <Suspense fallback={<LoadingCard label="Loading the menu" />}>
      <VendorFrame />
    </Suspense>
  );
}
