import Link from "next/link";
import { cx } from "@/components/cx";
import { SampleDataTag } from "@/components/ui/badge";

/** One quiet line at the bottom of app screens: honesty labels and the legal links. "Sample data" only for sample accounts. */
export function QuietFooter({ sample = false, className }: { sample?: boolean; className?: string }) {
  return (
    <footer className={cx("mx-auto flex w-full flex-wrap items-center gap-x-3 gap-y-1 border-t border-line px-5 py-4 text-[13px] text-muted", className)}>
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
    </footer>
  );
}
