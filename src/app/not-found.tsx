import Link from "next/link";
import { OpenAppLink } from "@/components/open-app-link";
import { Wordmark } from "@/components/brand";
import { QuietFooter } from "@/components/quiet-footer";
import { Icon } from "@/components/icons";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
      <header className="mx-auto flex h-16 w-full max-w-md items-center px-5">
        <Link href="/" className="inline-flex min-h-11 items-center rounded-lg" aria-label="NaijaPlate home">
          <Wordmark />
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-10 pb-16">
        <span className="grid size-14 place-items-center rounded-full bg-primary-tint text-primary">
          <Icon name="landmark" size={26} />
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="text-[30px] leading-tight font-semibold">We couldn&apos;t find that page</h1>
          <p className="text-[16px] leading-relaxed text-muted">The link may be old or mistyped.</p>
        </div>
        <OpenAppLink />
        <Link href="/" className={buttonClass({ variant: "secondary", size: "lg", block: true })}>
          Go to the home page
        </Link>
      </main>
      <QuietFooter tight sample={false} className="max-w-md" />
    </>
  );
}
