import { cx } from "@/components/cx";

/** A small Android head, drawn here (the icon set has none). */
function AndroidMark({ size = 18 }: { size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.6 9.48l1.84-3.18a.4.4 0 1 0-.69-.4l-1.87 3.22A11.4 11.4 0 0 0 12 8.08c-1.76 0-3.42.39-4.88 1.04L5.25 5.9a.4.4 0 1 0-.69.4L6.4 9.48A10.8 10.8 0 0 0 1 18h22a10.8 10.8 0 0 0-5.4-8.52zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z" />
    </svg>
  );
}

/** "Get the Android app": web only (hidden inside the app itself). */
export function AndroidAppLink({ className }: { className?: string }) {
  return (
    <a
      href="/naijaplate.apk"
      download
      rel="noopener"
      className={cx(
        "group inline-flex min-h-12 items-center gap-3 rounded-control border border-line-strong bg-surface py-2 pr-5 pl-3 text-left text-ink shadow-[0_6px_18px_-12px_rgba(15,27,51,.45)] transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-ok hover:shadow-[0_14px_28px_-16px_rgba(15,27,51,.5)] active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0 app:hidden",
        className,
      )}
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ok-tint text-ok transition-transform duration-200 group-hover:scale-110 motion-reduce:group-hover:scale-100">
        <AndroidMark size={20} />
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-[15px] font-semibold">Get the Android app</span>
        <span className="text-[12px] text-muted">Download the APK, free</span>
      </span>
      <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1 text-muted transition-transform duration-200 group-hover:translate-y-0.5 group-hover:text-ok motion-reduce:group-hover:translate-y-0">
        <path d="M12 4v12m-5-5l5 5 5-5M5 20h14" />
      </svg>
    </a>
  );
}
