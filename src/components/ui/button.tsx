import Link from "next/link";
import type { ComponentProps } from "react";
import { cx } from "@/components/cx";
import { Icon, type IconName } from "@/components/icons";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium transition-colors duration-150 select-none disabled:cursor-not-allowed";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-white hover:bg-primary-strong active:bg-primary-strong disabled:bg-line disabled:text-muted disabled:shadow-none",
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
  ...rest
}: Shared & ComponentProps<"button">) {
  return (
    <button
      type={type}
      className={buttonClass({ variant, size, block, className })}
      {...rest}
    >
      {icon && <Icon name={icon} />}
      {children}
      {iconAfter && <Icon name={iconAfter} />}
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
