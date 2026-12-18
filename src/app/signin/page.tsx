import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthScreen } from "@/components/auth/auth-screen";

export const metadata: Metadata = { title: "Sign in" };

// useSearchParams needs a Suspense boundary under Cache Components.
export default function SigninPage() {
  return (
    <Suspense>
      <AuthScreen mode="signin" />
    </Suspense>
  );
}
