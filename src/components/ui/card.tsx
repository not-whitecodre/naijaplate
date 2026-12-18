import type { ComponentProps } from "react";
import { cx } from "@/components/cx";

export function Card({
  as: Tag = "div",
  padded = true,
  className,
  ...rest
}: { as?: "div" | "section" | "article" | "li"; padded?: boolean } & ComponentProps<"div">) {
  return (
    <Tag
      className={cx(
        "rounded-card border border-line bg-surface",
        padded && "p-4 sm:p-5",
        className,
      )}
      {...(rest as object)}
    />
  );
}

// Small uppercase label above a group of content.
export function Eyebrow({ className, ...rest }: ComponentProps<"p">) {
  return (
    <p
      className={cx("text-xs font-semibold tracking-[0.08em] text-muted uppercase", className)}
      {...rest}
    />
  );
}

export function Divider({ className }: { className?: string }) {
  return <hr className={cx("border-0 border-t border-line", className)} />;
}
