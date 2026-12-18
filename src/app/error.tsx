"use client";

import Link from "next/link";
import { Icon } from "@/components/icons";
import { Button, buttonClass } from "@/components/ui/button";

// Shown if a page crashes while rendering. Plain words, a way to retry, a way out.
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-16 pb-16">
      <span className="grid size-14 place-items-center rounded-full bg-danger-tint text-danger">
        <Icon name="alert" size={26} />
      </span>
      <div className="flex flex-col gap-2">
        <h1 className="text-[30px] leading-tight font-semibold">Something went wrong</h1>
        <p className="text-[16px] leading-relaxed text-muted">This screen didn&apos;t load properly. Try again, or start from the home page.</p>
      </div>
      <div className="flex flex-col gap-3">
        <Button size="lg" block icon="refresh" onClick={() => retry()}>
          Try again
        </Button>
        <Link href="/" className={buttonClass({ size: "lg", variant: "ghost", block: true })}>
          Go to the home page
        </Link>
      </div>
    </main>
  );
}
