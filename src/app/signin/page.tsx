import type { Metadata } from "next";
import { PRIVATE } from "@/components/seo";
import { Suspense } from "react";
import { AuthFallback } from "@/components/auth/auth-fallback";
import { AuthScreen } from "@/components/auth/auth-screen";

export const metadata: Metadata = { robots: PRIVATE, title: "Sign in" };

// useSearchParams needs a Suspense boundary under Cache Components.
export default function SigninPage() {
  return (
    <Suspense fallback={<AuthFallback mode="signin" />}>
      <AuthScreen mode="signin" />
    </Suspense>
  );
}
