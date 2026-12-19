import type { DemoUser } from "@/lib/contract";
import { cx } from "@/components/cx";
import { Icon } from "@/components/icons";
import { RoleLabel } from "@/components/ui/badge";

/*
  One sample account in the demo switcher. The whole card is the button.
  Rendered as a <button> so it can sit inside a form that posts the userId.
*/
export function DemoUserCard({
  user,
  current,
  busy,
  ...rest
}: {
  user: DemoUser;
  current?: boolean;
  busy?: boolean;
} & Omit<React.ComponentProps<"button">, "children">) {
  const initials = user.displayName
    .replace(/^Demo\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <button
      type="submit"
      name="userId"
      value={user.userId}
      aria-current={current ? "true" : undefined}
      aria-busy={busy || undefined}
      className={cx(
        "flex w-full items-center gap-4 rounded-card border bg-surface p-5 text-left whitespace-normal transition-colors duration-150",
        current ? "border-primary bg-primary-tint ring-1 ring-primary" : "border-line hover:border-primary active:border-primary",
        "disabled:opacity-60",
      )}
      {...rest}
    >
      <span
        aria-hidden
        className={cx(
          "grid size-11 shrink-0 place-items-center rounded-full font-display text-base font-medium",
          user.role === "vendor" ? "bg-ink text-white" : user.role === "supplier" ? "bg-ok text-white" : "bg-primary text-white",
        )}
      >
        {user.role === "vendor" ? <Icon name="store" size={22} /> : user.role === "supplier" ? <Icon name="crate" size={22} /> : initials}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{user.displayName}</span>
          <RoleLabel role={user.role} />
        </span>
        <span className="text-sm leading-snug text-muted">{user.blurb}</span>
      </span>
      <Icon
        name={current ? "check" : busy ? "refresh" : "arrow-right"}
        className={cx(current ? "text-primary" : "text-muted", busy && "animate-spin motion-reduce:animate-none")}
      />
    </button>
  );
}
