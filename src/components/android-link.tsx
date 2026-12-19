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
        "inline-flex min-h-11 items-center gap-2 rounded-control text-sm font-medium text-muted hover:text-ink app:hidden",
        className,
      )}
    >
      <AndroidMark />
      Get the Android app
    </a>
  );
}
