import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Wordmark } from "@/components/brand";
import { LoadingCard } from "@/components/ui/skeleton";
import { SigninPanel } from "./signin-panel";

export const metadata: Metadata = { title: "Sign in" };

export default function SigninPage() {
  return (
    <>
      <header className="mx-auto flex h-16 w-full max-w-md items-center px-5">
        <Link href="/" className="inline-flex min-h-11 items-center rounded-lg" aria-label="NaijaPlate home">
          <Wordmark />
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-5 pt-6 pb-16">
        <div className="flex flex-col gap-3">
          <h1 className="text-[30px] leading-tight font-semibold">Sign in to NaijaPlate</h1>
          <p className="text-[16px] leading-relaxed text-muted">
            Plan balanced meals from vendors near you, or put your food stall in front of people nearby.
          </p>
        </div>
        {/* useSearchParams needs a Suspense boundary under Cache Components. */}
        <Suspense fallback={<LoadingCard label="Loading sign-in" />}>
          <SigninPanel />
        </Suspense>
      </main>
    </>
  );
}
