import { SAMPLE_DATA_LINE, SampleDataTag } from "@/components/ui/badge";

// On every page: the honesty label the spec requires.
export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-xl flex-wrap items-center gap-x-3 gap-y-2 px-5 py-5 text-[13px] text-muted lg:max-w-6xl lg:px-10">
        <SampleDataTag />
        <span>{SAMPLE_DATA_LINE}</span>
      </div>
    </footer>
  );
}
