import type { Metadata } from "next";
import { PRIVATE } from "@/components/seo";
import { Suspense } from "react";
import { AuthFallback } from "@/components/auth/auth-fallback";
import { AuthScreen } from "@/components/auth/auth-screen";

export const metadata: Metadata = { robots: PRIVATE, title: "Create your account" };

export default function SignupPage() {
  return (
    <Suspense fallback={<AuthFallback mode="signup" />}>
      <AuthScreen mode="signup" />
    </Suspense>
  );
}
