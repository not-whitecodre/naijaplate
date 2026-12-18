import type { Metadata } from "next";
import { Wordmark } from "@/components/brand";
import { QuietFooter } from "@/components/quiet-footer";
import { Icon } from "@/components/icons";
import { RetryButton } from "./retry-button";

export const metadata: Metadata = { title: "You're offline", robots: { index: false } };

// Saved by the service worker; shown when a page can't load with no connection.
export default function OfflinePage() {
  return (
    <>
      <header className="mx-auto flex h-16 w-full max-w-md items-center px-5">
        <Wordmark />
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-10 pb-16">
        <span className="grid size-14 place-items-center rounded-full bg-warn-tint text-warn">
          <Icon name="offline" size={26} />
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="text-[30px] leading-tight font-semibold">You&apos;re offline</h1>
          <p className="text-[16px] leading-relaxed text-muted">
            NaijaPlate needs a connection to check what vendors near you have today. Your plan will be here when you&apos;re back online.
          </p>
        </div>
        <RetryButton />
      </main>
      <QuietFooter sample={false} className="max-w-md" />
    </>
  );
}
