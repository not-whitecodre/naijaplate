import { useId, type ComponentProps, type ReactNode } from "react";
import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";

const control =
  "w-full rounded-control border bg-surface text-ink placeholder:text-muted/70 transition-colors duration-150 focus:border-primary focus:outline-none focus-visible:outline-3 focus-visible:outline-primary/30 focus-visible:outline-offset-0";

type FieldBits = {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  /** Large label for one-question-per-screen vendor steps. */
  big?: boolean;
  /** Larger text and height in the control itself. */
  large?: boolean;
};

function FieldShell({
  id,
  label,
  hint,
  error,
  big,
  children,
}: FieldBits & { id: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      <label
        htmlFor={id}
        className={cx(
          "font-medium text-ink",
          big ? "font-display text-2xl leading-tight" : "text-sm",
        )}
      >
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className={cx("text-muted", big ? "text-base" : "text-sm")}>
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p id={`${id}-error`} className="flex items-center gap-1.5 text-sm font-medium text-danger">
          <Icon name="alert" size={16} />
          {error}
        </p>
      )}
    </div>
  );
}

function describedBy(id: string, hint?: ReactNode, error?: string) {
  return [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
}

export function TextField({
  label,
  hint,
  error,
  big,
  large,
  prefix,
  id: idProp,
  className,
  ...rest
}: FieldBits & { prefix?: string } & Omit<ComponentProps<"input">, "prefix">) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} big={big}>
      <div className="relative">
        {prefix && (
          <span aria-hidden className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-lg text-muted">
            {prefix}
          </span>
        )}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
          className={cx(
            control,
            prefix ? "pr-4 pl-9" : "px-4",
            big || large ? "min-h-14 text-lg" : "min-h-13 text-base",
            error ? "border-danger" : "border-line-strong",
            className,
          )}
          {...rest}
        />
      </div>
    </FieldShell>
  );
}

export function TextArea({
  label,
  hint,
  error,
  big,
  large,
  id: idProp,
  className,
  rows = 4,
  ...rest
}: FieldBits & ComponentProps<"textarea">) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} big={big}>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cx(
          control,
          "px-4 py-3 leading-relaxed",
          big || large ? "text-lg" : "text-base",
          error ? "border-danger" : "border-line-strong",
          className,
        )}
        {...rest}
      />
    </FieldShell>
  );
}
