import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton, ListSkeleton } from "@/components/ui/skeleton";
import { SupplierFrame } from "./supplier-detail";

export const metadata: Metadata = { title: "Supplier" };

// The id is read in the browser (useParams), inside Suspense, so the page stays a static shell.
export default function SupplierPage() {
  return (
    <Suspense
      fallback={
        <PageSkeleton label="Loading the supplier">
          <ListSkeleton rows={4} thumb={false} label="" />
        </PageSkeleton>
      }
    >
      <SupplierFrame />
    </Suspense>
  );
}
