import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountControl } from "@/components/account-control";
import { AppHeader } from "@/components/brand";
import { LoadingCard } from "@/components/ui/skeleton";
import { VendorDetailView } from "./vendor-detail";

export const metadata: Metadata = { title: "Vendor" };

// The id is read in the browser (useParams), so this page stays a static
// shell under Cache Components; the data comes from GET /api/vendors/[id].
export default function VendorPage() {
  return (
    <>
      <AppHeader right={<AccountControl />} />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pt-6 pb-16">
        <Suspense fallback={<LoadingCard label="Loading the menu" />}>
          <VendorDetailView />
        </Suspense>
      </main>
    </>
  );
}
