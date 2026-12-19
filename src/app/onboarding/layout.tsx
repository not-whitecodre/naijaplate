import type { Metadata } from "next";
import { PRIVATE } from "@/components/seo";

// Signed-in screens: kept out of search results (every page below this folder).
export const metadata: Metadata = { robots: PRIVATE };

export default function PrivateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
