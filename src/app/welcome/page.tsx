import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthHeader } from "@/components/auth-header";
import { WelcomeChoice } from "./welcome-choice";

export const metadata: Metadata = { title: "Welcome" };

export default function WelcomePage() {
  return (
    <>
      <AuthHeader />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-8 pb-16">
        <Suspense>
          <WelcomeChoice />
        </Suspense>
      </main>
    </>
  );
}
