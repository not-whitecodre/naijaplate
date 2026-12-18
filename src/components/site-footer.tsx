import { Icon } from "@/components/icons";

// On every page: the honesty label the spec requires.
export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-5 text-[13px] text-muted">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-warn/25 bg-warn-tint px-2.5 py-1 font-semibold text-warn">
          <Icon name="info" size={14} />
          Sample data
        </span>
        <span>Vendors, people and prices here are fictional.</span>
      </div>
    </footer>
  );
}
