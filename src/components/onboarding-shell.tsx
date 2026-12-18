import Link from "next/link";
import type { ReactNode } from "react";
import type { Role } from "@/lib/contract";
import { AccountControl } from "@/components/account-control";
import { AppHeader, Wordmark } from "@/components/brand";
import { ExitLink } from "@/components/exit-link";
import { QuietFooter } from "@/components/quiet-footer";

/*
  First-run screens (welcome, eater setup, vendor setup).
  Phones: the usual top bar and the quiet footer.
  Laptops: no app chrome. A small logo and "Sign out", the question centred
  in the window on a calm card. A step can mark itself data-wide (the map)
  to get a wider card.
*/
export function OnboardingShell({ role, children }: { role?: Role; children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-1 flex-col lg:bg-[radial-gradient(1200px_600px_at_50%_-10%,#e8eefd,transparent_70%),radial-gradient(900px_500px_at_100%_110%,#fff3dc,transparent_70%)]">
      <div className="lg:hidden">
        <AppHeader role={role} right={<AccountControl />} width="max-w-md" />
      </div>
      <header className="hidden h-16 items-center justify-between px-8 lg:flex">
        <Link href="/" className="inline-flex min-h-11 items-center rounded-lg" aria-label="NaijaPlate home">
          <Wordmark compact />
        </Link>
        <ExitLink />
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-6 pb-16 lg:max-w-xl lg:justify-center lg:px-0 lg:pt-4 lg:pb-24 lg:has-[[data-wide]]:max-w-2xl">
        <div className="lg:rounded-[28px] lg:border lg:border-line lg:bg-surface lg:p-10 lg:shadow-[0_30px_60px_-40px_rgba(15,27,51,.35)]">{children}</div>
      </main>
      <div className="lg:hidden">
        <QuietFooter tight className="max-w-md" />
      </div>
    </div>
  );
}
