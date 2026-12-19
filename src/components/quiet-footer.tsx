import Link from "next/link";
import { cx } from "@/components/cx";
import { SampleDataTag } from "@/components/ui/badge";

/** One quiet line at the bottom of app screens: honesty labels and the legal links. "Sample data" only for sample accounts. */
export function QuietFooter({ sample = false, className, tight }: { sample?: boolean; className?: string; tight?: boolean }) {
  return (
    // The rule sits inside the same side padding as the page's main column, so the page has one edge.
    <footer className={cx("mx-auto w-full px-5 text-[13px] text-muted app:hidden", !tight && "lg:px-10", className)}>
      <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 border-t border-line py-4">
      {sample && <SampleDataTag />}
      <span>Not medical advice.</span>
      <span className="ml-auto flex items-center">
        <Link href="/privacy" className="inline-flex min-h-11 items-center px-2 hover:text-ink">
          Privacy
        </Link>
        <Link href="/terms" className="inline-flex min-h-11 items-center px-2 hover:text-ink">
          Terms
        </Link>
      </span>
      </div>
    </footer>
  );
}
