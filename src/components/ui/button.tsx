import Link from "next/link";
import type { ComponentProps } from "react";
import { cx } from "@/components/cx";
import { Icon, type IconName } from "@/components/icons";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "md" | "lg";

const base =
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-150 select-none active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-white shadow-[0_1px_0_rgba(15,27,51,.08)] hover:-translate-y-px hover:bg-primary-strong hover:shadow-[0_10px_20px_-12px_rgba(31,79,216,.7)] active:translate-y-0 active:bg-primary-strong disabled:translate-y-0 disabled:bg-line disabled:text-muted disabled:shadow-none motion-reduce:hover:translate-y-0",
  secondary:
    "border border-line bg-surface text-ink hover:border-primary hover:text-primary active:bg-primary-tint disabled:opacity-50 disabled:hover:border-line disabled:hover:text-ink",
  ghost: "text-primary hover:bg-primary-tint active:bg-primary-tint disabled:opacity-50",
  danger: "border border-danger/30 bg-danger-tint text-danger hover:border-danger disabled:opacity-50",
};

// 52px for ordinary actions, 56px for the main action on a screen.
const sizes: Record<ButtonSize, string> = {
  md: "min-h-13 px-5 text-[15px]",
  lg: "min-h-14 px-6 text-base",
};

type Shared = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconAfter?: IconName;
  block?: boolean;
};

/** A small spinner that sits where the label was, so the button keeps its width. */
function Spinner() {
  return (
    <span aria-hidden className="absolute inset-0 grid place-items-center">
      <span className="size-4.5 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" />
    </span>
  );
}

export function buttonClass({
  variant = "primary",
  size = "md",
  block,
  className,
}: Shared & { className?: string }) {
  return cx(base, variants[variant], sizes[size], block && "w-full", className);
}

export function Button({
  variant,
  size,
  icon,
  iconAfter,
  block,
  className,
  children,
  type = "button",
  loading,
  disabled,
  ...rest
}: Shared & ComponentProps<"button"> & { loading?: boolean }) {
  return (
    <button
      type={type}
      className={buttonClass({ variant, size, block, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      <span className={loading ? "invisible inline-flex items-center gap-2" : "contents"}>
        {icon && <Icon name={icon} />}
        {children}
        {iconAfter && <Icon name={iconAfter} />}
      </span>
      {loading && <Spinner />}
    </button>
  );
}

export function ButtonLink({
  variant,
  size,
  icon,
  iconAfter,
  block,
  className,
  children,
  ...rest
}: Shared & ComponentProps<typeof Link>) {
  return (
    <Link className={buttonClass({ variant, size, block, className })} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
      {iconAfter && <Icon name={iconAfter} />}
    </Link>
  );
}
