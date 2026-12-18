import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { LoadingCard } from "@/components/ui/skeleton";
import { VendorDetailView } from "./vendor-detail";

export const metadata: Metadata = { title: "Vendor" };

// The id is read in the browser (useParams), so this page stays a static
// shell under Cache Components; the data comes from GET /api/vendors/[id].
export default function VendorPage() {
  return (
    <AppShell width="medium">
      <Suspense fallback={<LoadingCard label="Loading the menu" />}>
        <VendorDetailView />
      </Suspense>
    </AppShell>
  );
}
