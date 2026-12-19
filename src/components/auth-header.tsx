import Link from "next/link";
import { Wordmark } from "@/components/brand";
import { Icon } from "@/components/icons";

/** Sign-in and welcome: just the logo and a way back home. */
export function AuthHeader() {
  return (
    <header className="mx-auto flex h-16 w-full max-w-md items-center justify-between gap-3 px-5">
      <Link href="/" className="inline-flex min-h-11 items-center rounded-lg" aria-label="NaijaPlate home">
        <Wordmark compact />
      </Link>
      <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-primary app:hidden">
        <Icon name="arrow-left" size={16} />
        Back to home
      </Link>
    </header>
  );
}
