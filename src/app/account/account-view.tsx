"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { AccountView, SessionUser } from "@/lib/contract";
import { useSignOut } from "@/components/account-control";
import { CodeStep } from "@/components/auth/code-step";
import { cx } from "@/components/cx";
import { AndroidAppLink } from "@/components/android-link";
import { Avatar, removeAvatar, uploadAvatar } from "@/components/avatar";
import { Icon, type IconName } from "@/components/icons";
import { RequireSession } from "@/components/require-session";
import { postJson, readJson, sendJson, sessionChanged } from "@/components/session";
import { toast } from "@/components/toast";
import { SampleBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { StateNotice } from "@/components/ui/notice";
import { PageSkeleton, Skeleton } from "@/components/ui/skeleton";

const NAME_MIN = 2;
const NAME_MAX = 60;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const message = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-line pt-8 first:border-0 first:pt-0">
      <h2 className="text-xl font-medium">{title}</h2>
      {children}
    </section>
  );
}

function Row({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <p className="flex items-start gap-3 text-[15px] leading-snug">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-canvas text-muted">
        <Icon name={icon} size={18} />
      </span>
      <span className="min-w-0 pt-2">{children}</span>
    </p>
  );
}

function AccountSkeleton() {
  return (
    <PageSkeleton label="Loading your account">
      <div aria-hidden className="flex flex-col gap-8">
        <div className="flex items-center gap-4">
          <Skeleton className="size-16 rounded-full" />
          <Skeleton className="h-12 flex-1 rounded-control" />
        </div>
        <div className="flex flex-col gap-3 border-t border-line pt-8">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-12 w-full rounded-control" />
        </div>
        <div className="flex flex-col gap-3 border-t border-line pt-8">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-9 w-2/3" />
          <Skeleton className="h-9 w-1/2" />
        </div>
      </div>
    </PageSkeleton>
  );
}

/** The photo: tap to choose one (or remove it). Shrunk and cropped square in the browser first. */
function PhotoControl({
  view,
  name,
  onChange,
  onError,
}: {
  view: AccountView;
  name: string;
  onChange: (url: string | null) => void;
  onError: (text: string | null) => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!menu) return;
    const away = (e: PointerEvent) => box.current && !box.current.contains(e.target as Node) && setMenu(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [menu]);

  async function run(job: () => Promise<void>) {
    setMenu(false);
    setBusy(true);
    onError(null);
    try {
      await job();
      sessionChanged();
    } catch (err) {
      onError(message(err, "That didn't work. Try again."));
    } finally {
      setBusy(false);
    }
  }

  const pick = () => file.current?.click();
  const photo = (
    <span className="relative block size-16">
      <Avatar name={name} url={view.avatarUrl} size={64} className="text-2xl" />
      {busy && (
        <span aria-hidden className="absolute inset-0 grid place-items-center rounded-full bg-ink/45">
          <span className="size-5 animate-spin rounded-full border-2 border-white border-r-transparent motion-reduce:animate-none" />
        </span>
      )}
    </span>
  );

  if (!view.canEdit) return <div className="mt-7 shrink-0">{photo}</div>;

  return (
    <div ref={box} className="relative mt-7 flex shrink-0 flex-col items-center gap-2">
      <button
        type="button"
        disabled={busy}
        aria-busy={busy || undefined}
        aria-haspopup={view.avatarUrl ? "menu" : undefined}
        aria-expanded={view.avatarUrl ? menu : undefined}
        onClick={() => (view.avatarUrl ? setMenu(!menu) : pick())}
        className="relative rounded-full transition-transform duration-150 active:scale-[0.97] motion-reduce:transition-none"
      >
        {photo}
        <span aria-hidden className="absolute -right-0.5 -bottom-0.5 grid size-7 place-items-center rounded-full border-2 border-surface bg-primary text-white">
          <Icon name="pencil" size={13} />
        </span>
        <span className="sr-only">{view.avatarUrl ? "Change or remove your photo" : "Add a photo"}</span>
      </button>
      <input
        ref={file}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          void run(async () => {
            onChange(await uploadAvatar(f));
            toast("Photo saved.");
          });
        }}
      />
      {menu && (
        <div role="menu" className="np-in absolute top-full left-0 z-30 mt-2 flex w-48 flex-col gap-1 rounded-card border border-line bg-surface p-1.5 shadow-[0_18px_40px_-20px_rgba(15,27,51,.45)]">
          <button role="menuitem" type="button" onClick={pick} className="flex min-h-11 items-center gap-2.5 rounded-control px-3 text-left text-[15px] font-medium hover:bg-canvas">
            <Icon name="pencil" size={17} />
            Choose photo
          </button>
          <button
            role="menuitem"
            type="button"
            onClick={() =>
              void run(async () => {
                await removeAvatar();
                onChange(null);
                toast("Photo removed.");
              })
            }
            className="flex min-h-11 items-center gap-2.5 rounded-control px-3 text-left text-[15px] font-medium text-danger hover:bg-danger-tint"
          >
            <Icon name="x" size={17} />
            Remove photo
          </button>
        </div>
      )}
    </div>
  );
}

/** Name: Save shows only once it has changed. */
function NameBlock({ view, onSaved }: { view: AccountView; onSaved: (v: AccountView) => void }) {
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [name, setName] = useState(view.displayName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clean = name.trim().replace(/\s+/g, " ");
  const changed = clean !== view.displayName;
  const problem = clean.length < NAME_MIN ? "Your name needs at least 2 letters." : clean.length > NAME_MAX ? "Keep it under 60 letters." : null;

  async function save() {
    if (!changed || problem || busy) return;
    setBusy(true);
    setError(null);
    try {
      const v = await sendJson<AccountView>("/api/account", "PATCH", { displayName: clean });
      onSaved(v);
      setName(v.displayName);
      sessionChanged();
      toast("Name saved.");
    } catch (err) {
      setError(message(err, "That didn't save. Try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      className="flex items-start gap-4"
    >
      <PhotoControl
        view={view}
        name={clean || view.displayName}
        onChange={(url) => onSaved({ ...view, avatarUrl: url })}
        onError={setPhotoError}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <TextField
          label="Your name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          readOnly={!view.canEdit}
          maxLength={NAME_MAX}
          autoComplete="name"
          error={(changed && problem) || error || undefined}
        />
        <p className="-mt-1 text-[13px] text-muted">Your photo is only shown to you, never to vendors or other people.</p>
        {photoError && (
          <p role="alert" className="flex items-start gap-2 rounded-control bg-danger-tint px-4 py-3 text-sm font-medium text-danger">
            <Icon name="alert" size={18} className="mt-px shrink-0" />
            {photoError}
          </p>
        )}
        {view.canEdit && changed && (
          <div className="np-in flex gap-2">
            <Button type="submit" loading={busy} disabled={!!problem}>
              Save
            </Button>
            <Button type="button" variant="secondary" onClick={() => setName(view.displayName)}>
              Cancel
            </Button>
          </div>
        )}
      </div>
    </form>
  );
}

type EmailStage = { kind: "show" } | { kind: "enter"; text: string; error: string | null; busy: boolean } | { kind: "code"; email: string };

function EmailBlock({ view, onChanged }: { view: AccountView; onChanged: (v: AccountView) => void }) {
  const [stage, setStage] = useState<EmailStage>({ kind: "show" });

  async function start(email: string) {
    await postJson<{ ok: true }>("/api/account/email/start", { email });
  }

  async function send(text: string) {
    const email = text.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      setStage({ kind: "enter", text, error: "Enter an email address like name@example.com.", busy: false });
      return;
    }
    if (email === view.email) {
      setStage({ kind: "enter", text, error: "That's the address you already use.", busy: false });
      return;
    }
    setStage({ kind: "enter", text, error: null, busy: true });
    try {
      await start(email);
      setStage({ kind: "code", email });
    } catch (err) {
      setStage({ kind: "enter", text, error: message(err, "We couldn't send a code just now. Try again."), busy: false });
    }
  }

  if (view.signInMethod === "google") {
    return (
      <div className="flex flex-col gap-2">
        <p className="rounded-control border border-line bg-canvas px-4 py-3 text-[15px] font-medium break-all">{view.email}</p>
        <p className="text-sm text-muted">This email comes from your Google account, so you change it there.</p>
      </div>
    );
  }

  if (stage.kind === "enter") {
    return (
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void send(stage.text);
        }}
        className="np-in flex flex-col gap-3"
      >
        <TextField
          label="New email address"
          hint="We'll send a 6-digit code to it. Your address changes once you enter the code."
          type="email"
          inputMode="email"
          autoComplete="email"
          autoFocus
          value={stage.text}
          onChange={(e) => setStage({ ...stage, text: e.target.value, error: null })}
          error={stage.error ?? undefined}
        />
        <div className="flex gap-2">
          <Button type="submit" loading={stage.busy}>
            Send code
          </Button>
          <Button type="button" variant="secondary" onClick={() => setStage({ kind: "show" })}>
            Cancel
          </Button>
        </div>
      </form>
    );
  }

  if (stage.kind === "code") {
    return (
      <div className="np-in flex flex-col gap-3">
        <p className="text-[15px]">
          Enter the code we sent to <span className="font-medium break-all">{stage.email}</span>.
        </p>
        <CodeStep<AccountView>
          email={stage.email}
          verifyPath="/api/account/email/verify"
          changeLabel="Use a different address"
          onVerified={(v) => {
            onChanged(v);
            setStage({ kind: "show" });
            sessionChanged();
            toast("Email changed.");
          }}
          onResend={() => start(stage.email)}
          onChangeEmail={() => setStage({ kind: "enter", text: stage.email, error: null, busy: false })}
        />
        <button
          type="button"
          onClick={() => setStage({ kind: "show" })}
          className="-ml-2 inline-flex h-11 items-center self-start rounded-control px-2 text-sm font-medium text-muted hover:text-ink"
        >
          Keep my current address
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-h-12 items-center gap-3 rounded-control border border-line bg-surface py-1.5 pr-1.5 pl-4">
      <p className="min-w-0 flex-1 text-[15px] font-medium break-all">{view.email ?? "No email on this account"}</p>
      {view.canChangeEmail && (
        <Button type="button" variant="secondary" className="shrink-0" onClick={() => setStage({ kind: "enter", text: "", error: null, busy: false })}>
          Change
        </Button>
      )}
    </div>
  );
}

function Account({ user }: { user: SessionUser }) {
  const [load, setLoad] = useState<{ kind: "loading" } | { kind: "error" } | { kind: "ready"; view: AccountView }>({ kind: "loading" });
  const { busy, signOut } = useSignOut();
  const router = useRouter();

  async function fetchAccount() {
    setLoad({ kind: "loading" });
    try {
      const view = await fetch("/api/account", { cache: "no-store" }).then((r) => readJson<AccountView>(r));
      setLoad({ kind: "ready", view });
    } catch (err) {
      if ((err as { status?: number }).status === 401) {
        router.replace(`/signin?next=${encodeURIComponent("/account")}`);
        return;
      }
      setLoad({ kind: "error" });
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchAccount();
    // Once on mount; the Try again button calls it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (load.kind === "loading") return <AccountSkeleton />;
  if (load.kind === "error") {
    return (
      <StateNotice
        tone="danger"
        icon="offline"
        title="Couldn't load your account"
        live
        action={
          <Button variant="secondary" icon="refresh" onClick={() => void fetchAccount()}>
            Try again
          </Button>
        }
      >
        Check your connection, then try again.
      </StateNotice>
    );
  }

  const view = load.view;
  const set = (v: AccountView) => setLoad({ kind: "ready", view: v });
  const role = view.role ?? user.role;
  const method = view.signInMethod === "google" ? "Google" : view.signInMethod === "email" ? "an email code" : "a sample account";

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-[30px] leading-tight font-semibold">Your account</h1>
        <p className="text-[15px] text-muted">Your name and how you sign in.</p>
      </header>

      {!view.canEdit && (
        <p className="flex items-start gap-2 rounded-control bg-warn-tint px-4 py-3 text-sm font-medium text-warn">
          <Icon name="info" size={18} className="mt-px shrink-0" />
          Sample accounts can&apos;t be changed.
        </p>
      )}

      <div className="flex flex-col gap-8">
        <Block title="Name">
          <NameBlock key={view.displayName} view={view} onSaved={set} />
        </Block>

        <Block title="Email">
          <EmailBlock view={view} onChanged={set} />
        </Block>

        <Block title="How you use NaijaPlate">
          <div className="flex flex-col gap-3">
            <Row icon={role === "vendor" ? "store" : role === "supplier" ? "crate" : "plate"}>
              {role === "vendor"
                ? "You sell food on NaijaPlate."
                : role === "supplier"
                  ? "You sell ingredients on NaijaPlate."
                  : "You plan your meals with NaijaPlate."}
              {user.isSample && (
                <span className="ml-2 inline-flex align-middle">
                  <SampleBadge />
                </span>
              )}
            </Row>
            <Row icon="user">Signed in with {method}.</Row>
          </div>
          <Link
            href={role === "vendor" ? "/vendor/shop" : role === "supplier" ? "/supplier" : "/profile"}
            className={cx(
              "flex min-h-12 items-center justify-between gap-3 rounded-control border border-line px-4 text-[15px] font-medium text-primary hover:border-primary hover:bg-primary-tint",
            )}
          >
            {role === "vendor"
              ? "Shop name and details are in Shop details"
              : role === "supplier"
                ? "Your price list and business details"
                : "Your area, budget and foods are in Settings"}
            <Icon name="arrow-right" size={18} className="shrink-0" />
          </Link>
        </Block>

        <div className="border-t border-line pt-8">
          <Button type="button" variant="danger" icon="logout" loading={busy} onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>

        {/* In the app there's no site footer, so the legal pages live here. */}
        <section aria-labelledby="about-h" className="hidden flex-col gap-3 border-t border-line pt-8 app:flex">
          <h2 id="about-h" className="text-xl font-medium">
            About NaijaPlate
          </h2>
          <div className="flex flex-col divide-y divide-line overflow-hidden rounded-control border border-line">
            {[
              ["/privacy", "Privacy"],
              ["/terms", "Terms"],
            ].map(([href, label]) => (
              <Link key={href} href={href} className="flex min-h-12 items-center justify-between px-4 text-[15px] font-medium hover:bg-canvas">
                {label}
                <Icon name="chevron-right" size={16} className="text-muted" />
              </Link>
            ))}
          </div>
          <p className="text-[13px] text-muted">General healthy-eating guidance, not medical advice.</p>
        </section>

        <AndroidAppLink className="-ml-0.5 self-start" />
      </div>
    </div>
  );
}

export function AccountScreen() {
  return (
    <RequireSession allow={(u) => u.role !== null && !u.needsOnboarding} fallback={<AccountSkeleton />}>
      {(user) => <Account user={user} />}
    </RequireSession>
  );
}
