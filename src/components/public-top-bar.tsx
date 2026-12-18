"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand";
import { Icon } from "@/components/icons";
import { nextPathFor, useSession } from "@/components/session";

/** The public marketplace bar: logo, an optional search slot, and sign-in on the right. No sidebar, no tab bar. */
export function PublicTopBar({ search }: { search?: ReactNode }) {
  const { state } = useSession();
  const user = state.kind === "ready" ? state.user : null;
  return (
    <header style={{ viewTransitionName: "site-header" }} className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3 lg:flex-nowrap lg:px-10">
        <Link href="/" className="inline-flex min-h-11 items-center rounded-lg" aria-label="NaijaPlate home">
          <Wordmark compact />
        </Link>
        <div className="order-3 w-full lg:order-2 lg:flex-1">{search}</div>
        <div className="order-2 ml-auto flex items-center gap-1 lg:order-3">
          {user ? (
            <Link href={nextPathFor(user)} className="inline-flex min-h-11 items-center gap-1.5 rounded-control bg-primary px-4 text-sm font-medium whitespace-nowrap text-white hover:bg-primary-strong">
              Open the app
              <Icon name="arrow-right" size={16} />
            </Link>
          ) : (
            <>
              <Link href="/signin" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-primary max-[359px]:hidden">
                Sign in
              </Link>
              <Link href="/signup" className="inline-flex min-h-11 items-center rounded-control bg-primary px-4 text-sm font-medium whitespace-nowrap text-white hover:bg-primary-strong">
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
