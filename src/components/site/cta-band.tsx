import Link from "next/link";
import { Icon } from "@/components/icons";

/** The closing call to action used on every public page. */
export function CtaBand({ title = "Ready when you are", text = "Sign in with Google to set up in about a minute, or look around with a sample account first." }: { title?: string; text?: string }) {
  return (
    <section data-reveal className="relative isolate overflow-hidden rounded-[28px] bg-primary px-6 py-12 text-white lg:px-12 lg:py-16">
      <div aria-hidden className="absolute -top-24 -right-24 -z-10 size-72 rounded-full bg-white/10" />
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex max-w-xl flex-col gap-3">
          <h2 className="text-[30px] leading-tight font-semibold lg:text-[40px]">{title}</h2>
          <p className="text-[16px] leading-relaxed text-white/85">{text}</p>
        </div>
        <div className="flex flex-col gap-3 min-[420px]:flex-row">
          <Link href="/signup" className="inline-flex min-h-14 items-center justify-center gap-2 rounded-control bg-white px-6 font-medium whitespace-nowrap text-primary hover:bg-primary-tint">
            Get started
            <Icon name="arrow-right" />
          </Link>
          <Link href="/signin?sample=1" className="inline-flex min-h-14 items-center justify-center rounded-control px-6 font-medium whitespace-nowrap text-white ring-1 ring-white/50 hover:bg-white/10">
            Try a sample account
          </Link>
        </div>
      </div>
    </section>
  );
}
