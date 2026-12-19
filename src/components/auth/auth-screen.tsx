"use client";

import { useIsApp } from "@/components/use-is-app";
import { toast } from "@/components/toast";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent, useEffect } from "react";
import type { SessionUser } from "@/lib/contract";
import { BrandMark, Wordmark } from "@/components/brand";
import { cx } from "@/components/cx";
import { Icon, type IconName } from "@/components/icons";
import { canVisit, nextLabelFor, nextPathFor, postJson, useSession } from "@/components/session";
import { SigninArt, SignupArt } from "./auth-art";
import { CodeStep } from "./code-step";
import { SampleAccountsDialog } from "./sample-accounts";

/*
  Sign in (/signin, "Welcome back") and sign up (/signup, "Create your
  account") share this screen. Sign up asks first what you came for and
  carries it through as ?as=eater|vendor so /welcome can skip the question.
  Left: the card. Right (lg+): our own animated Ilorin network.
*/

type Mode = "signin" | "signup";
type As = "eater" | "vendor" | "supplier";

/** Only same-site paths, never "//evil.com" or a full URL. */
function safeNext(raw: string | null) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden className="shrink-0">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/** Compact buttons for these pages: 44 px on phones (touch), 40 px on laptops, 14 px text. */
const COMPACT = "inline-flex h-11 items-center justify-center gap-2 rounded-control px-4 text-sm font-medium whitespace-nowrap lg:h-10";

function SignedInCard({ user, next, mode }: { user: SessionUser; next: string | null; mode: Mode }) {
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setBusy(true);
    try {
      await fetch("/api/auth/signout", { method: "POST" });
      localStorage.removeItem("np-last-plan");
      toast("Signed out.");
    } catch {}
    window.location.reload();
  }
  return (
    <div className="flex flex-col gap-3 rounded-card border border-primary/20 bg-primary-tint p-4">
      <p className="flex items-start gap-2 text-[15px]">
        <Icon name="check" className="mt-0.5 shrink-0 text-primary" />
        <span>
          You&apos;re signed in as <span className="font-medium break-words">{user.displayName}</span>.
          {mode === "signup" && " To create a different account, sign out first."}
        </span>
      </p>
      <Link href={next && canVisit(user, next) ? next : nextPathFor(user)} className={cx(COMPACT, "w-full bg-primary text-white hover:bg-primary-strong")}>
        {nextLabelFor(user)}
        <Icon name="arrow-right" size={16} />
      </Link>
      <button type="button" onClick={() => void signOut()} disabled={busy} className={cx(COMPACT, "w-full border border-line-strong bg-surface text-ink hover:border-primary disabled:opacity-60")}>
        <Icon name="logout" size={16} />
        {busy ? "Signing out…" : "Sign out to use another account"}
      </button>
    </div>
  );
}

const GOALS: { as: As; icon: IconName; title: string; detail: string }[] = [
  { as: "eater", icon: "plate", title: "I want to eat well", detail: "A daily meal plan from vendors near you" },
  { as: "vendor", icon: "store", title: "I sell food", detail: "Put your menu in front of people nearby" },
  { as: "supplier", icon: "crate", title: "I sell ingredients", detail: "A price list for food vendors near you" },
];

function GoalChoice({ onPick }: { onPick: (as: As) => void }) {
  return (
    <ul className="flex flex-col gap-3">
      {GOALS.map((g) => (
        <li key={g.as}>
          <button
            type="button"
            onClick={() => onPick(g.as)}
            className="flex w-full items-center gap-3 rounded-card border border-line bg-surface p-3.5 text-left whitespace-normal transition-colors hover:border-primary active:border-primary"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-tint text-primary">
              <Icon name={g.icon} size={20} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[15px] font-medium">{g.title}</span>
              <span className="text-sm text-muted">{g.detail}</span>
            </span>
            <Icon name="arrow-right" className="text-muted" />
          </button>
        </li>
      ))}
    </ul>
  );
}

/*
  Android can kill the app while someone reads their code in Gmail. The
  "check your email" step is kept for 10 minutes so it reopens where it was.
*/
const STEP_KEY = "np-signin-step";
const STEP_TTL = 10 * 60_000;
type SavedStep = { email: string; sentAt: number; next: string | null; as: As | null };

export function readSavedStep(): SavedStep | null {
  try {
    const raw = localStorage.getItem(STEP_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as SavedStep;
    if (!s.email || Date.now() - s.sentAt > STEP_TTL) {
      localStorage.removeItem(STEP_KEY);
      return null;
    }
    return s;
  } catch {
    return null;
  }
}
const saveStep = (s: SavedStep) => {
  try {
    localStorage.setItem(STEP_KEY, JSON.stringify(s));
  } catch {}
};
export const clearSavedStep = () => {
  try {
    localStorage.removeItem(STEP_KEY);
  } catch {}
};

/** Inside the Android app with the native bridge: Google opens in the phone's browser. */
type NativeBridge = { openExternal: (url: string) => void };
const nativeBridge = () => (document.documentElement.hasAttribute("data-app") ? ((window as unknown as { NaijaPlateNative?: NativeBridge }).NaijaPlateNative ?? null) : null);

function AuthCard({
  mode,
  as,
  next,
  onDone,
  restored,
}: {
  mode: Mode;
  as: As | null;
  next: string | null;
  onDone: (u: SessionUser) => void;
  restored?: SavedStep | null;
}) {
  const [email, setEmail] = useState(restored?.email ?? "");
  const [step, setStep] = useState<"start" | "code">(restored ? "code" : "start");
  const secondsLeft = (at: number) => Math.max(0, 30 - Math.floor((Date.now() - at) / 1000));
  const [codeWait, setCodeWait] = useState(() => (restored ? secondsLeft(restored.sentAt) : 30));
  const isApp = useIsApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // App with the native bridge: Google is offered (opened outside). Old app builds: email only.
  const [appGoogle, setAppGoogle] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setAppGoogle(!!nativeBridge()), []);

  const after = next ?? (as ? `/welcome?as=${as}` : null);
  const googleHref = `/api/auth/google${after ? `?next=${encodeURIComponent(after)}` : ""}`;

  async function openGoogle(e: React.MouseEvent) {
    const bridge = nativeBridge();
    if (!bridge) return; // the web: follow the link as usual
    e.preventDefault();
    if (googleBusy) return;
    setGoogleBusy(true);
    setGoogleError(null);
    try {
      const { url } = await postJson<{ url: string }>(`/api/auth/google/app?next=${encodeURIComponent(after ?? "/")}`, {});
      bridge.openExternal(url);
    } catch {
      setGoogleError("Google sign-in isn't available right now. Use the email code instead.");
    } finally {
      setGoogleBusy(false);
    }
  }

  async function send(e?: FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await postJson("/api/auth/email/start", { email: email.trim() });
      saveStep({ email: email.trim(), sentAt: Date.now(), next: after, as });
      setCodeWait(30);
      setStep("code");
      toast("Code sent. Check your email.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't send the code. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (step === "code") {
    return (
      <CodeStep
        email={email.trim()}
        initialWait={codeWait}
        googleHint={!isApp || appGoogle}
        onVerified={(u) => {
          clearSavedStep();
          onDone(u);
        }}
        onResend={() =>
          postJson("/api/auth/email/start", { email: email.trim() }).then(() => {
            saveStep({ email: email.trim(), sentAt: Date.now(), next: after, as });
            toast("New code sent.");
          })
        }
        onChangeEmail={() => {
          clearSavedStep();
          setStep("start");
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Google refuses sign-in inside a WebView: in the app it opens in the phone's browser through the native bridge,
          and an app build without the bridge stays on the email code. */}
      <a
        href={googleHref}
        onClick={(e) => void openGoogle(e)}
        aria-busy={googleBusy || undefined}
        className={cx(COMPACT, "w-full gap-2.5 border border-line-strong bg-surface text-ink hover:border-primary", !appGoogle && "app:hidden")}
      >
        <GoogleG />
        {googleBusy ? "Opening Google…" : "Continue with Google"}
      </a>
      {googleError && (
        <p role="alert" className="text-sm font-medium text-danger">
          {googleError}
        </p>
      )}
      {!appGoogle && <p className="hidden w-full text-center text-[15px] text-muted app:block">We&apos;ll email you a 6-digit code.</p>}
      <div className={cx("flex items-center gap-4 text-sm text-muted", !appGoogle && "app:hidden")} aria-hidden>
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <form onSubmit={(e) => void send(e)} className="flex flex-col gap-3" noValidate>
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "email-error" : undefined}
            className="h-11 rounded-control border border-line-strong bg-surface px-3.5 text-base lg:h-10 lg:text-sm placeholder:text-muted/70 focus:border-primary focus:ring-3 focus:ring-primary/20 focus:outline-none"
          />
        </label>
        {error && (
          <p id="email-error" role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy || !email.trim()}
          className={cx(COMPACT, "w-full bg-ink text-white hover:bg-ink/90 disabled:opacity-50")}
        >
          {busy ? "Sending the code…" : "Continue with email"}
        </button>
      </form>
      <p className="text-center text-[13px] text-muted">
        {mode === "signin" ? "New here? Either way creates your account." : "Already have an account? The same buttons sign you in."}
      </p>
    </div>
  );
}

export function AuthScreen({ mode }: { mode: Mode }) {
  const params = useSearchParams();
  const router = useRouter();
  const next = safeNext(params.get("next"));
  const googleFailed = params.get("error") === "google";
  const asParam = params.get("as");
  const [as, setAs] = useState<As | null>(asParam === "eater" || asParam === "vendor" || asParam === "supplier" ? asParam : null);
  const [samples, setSamples] = useState(params.get("sample") === "1");
  const { state } = useSession();
  const signedIn = state.kind === "ready" ? state.user : null;

  // A code sent in the last 10 minutes (the app may have been killed meanwhile): reopen on that step.
  const [restored, setRestored] = useState<SavedStep | null>(null);
  useEffect(() => {
    const s = readSavedStep();
    if (!s) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRestored(s);
    if (s.as && !as) setAs(s.as);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function go(user: SessionUser) {
    const target = next ?? restored?.next ?? null;
    if (target && canVisit(user, target)) return router.push(target);
    if (user.role === null && as) return router.push(`/welcome?as=${as}`);
    router.push(nextPathFor(user));
  }

  const choosing = mode === "signup" && !as && !signedIn;
  const goal = GOALS.find((g) => g.as === as);

  return (
    <div className="grid min-h-svh lg:h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-4 lg:p-4">
      <div className="flex min-h-svh flex-col lg:min-h-0">
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 px-5 lg:px-6 app:hidden">
          <Link href="/" className="inline-flex min-h-11 items-center rounded-lg" aria-label="NaijaPlate home">
            <Wordmark compact />
          </Link>
          <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium whitespace-nowrap text-primary">
            <Icon name="arrow-left" size={16} />
            Back to home
          </Link>
        </header>

        <main className="flex flex-1 flex-col items-center justify-center px-5 py-8 lg:py-4 app:justify-center app:pt-[calc(1.5rem+env(safe-area-inset-top))] app:pb-[10svh]">
          <div className="flex w-full max-w-[360px] flex-col gap-5">
            {/* In the app there's no header: the brand sits above the heading instead. */}
            <div className="hidden flex-col items-center gap-2 app:flex">
              <BrandMark size={44} />
              <span className="font-display text-xl font-bold tracking-tight">
                Naija<span className="text-primary">Plate</span>
              </span>
            </div>
            <div className="flex flex-col gap-2 text-center">
              <h1 className="text-[30px] leading-tight font-semibold lg:text-[clamp(28px,4.4svh,36px)]">
                {mode === "signin" ? "Welcome back" : "Create your account"}
              </h1>
              <p className="text-[16px] text-muted">
                {mode === "signin"
                  ? "Pick up where you left off: today's plan or your shop."
                  : choosing
                    ? "First, what brings you to NaijaPlate?"
                    : (
                      <>
                        <span className="app:hidden">Free to use. One tap with Google, or a code by email.</span>
                        <span className="hidden app:inline">Free to use. We&apos;ll email you a code.</span>
                      </>
                    )}
              </p>
            </div>

            {googleFailed && (
              <p role="alert" className="flex items-start gap-2 rounded-control bg-danger-tint px-4 py-3 text-[15px] text-danger">
                <Icon name="alert" size={18} className="mt-0.5" />
                <span>Google sign-in didn&apos;t work. Try again, or use your email.</span>
              </p>
            )}

            {signedIn ? (
              <SignedInCard user={signedIn} next={next} mode={mode} />
            ) : choosing ? (
              <GoalChoice onPick={setAs} />
            ) : (
              <div className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4 shadow-[0_24px_48px_-36px_rgba(15,27,51,.45)] sm:p-5">
                {mode === "signup" && goal && (
                  <div className="flex items-center justify-between gap-3 rounded-control bg-canvas py-1 pr-1 pl-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <Icon name={goal.icon} size={18} className="shrink-0 text-primary" />
                      <span className="truncate">{goal.title}</span>
                    </span>
                    <button type="button" onClick={() => setAs(null)} className="inline-flex min-h-10 items-center rounded-lg px-2 font-medium whitespace-nowrap text-primary">
                      Change
                    </button>
                  </div>
                )}
                <AuthCard key={restored ? "restored" : "new"} mode={mode} as={as} next={next ?? restored?.next ?? null} onDone={go} restored={restored} />
              </div>
            )}

            <div className="flex flex-col items-center gap-1 text-center">
              {!signedIn && (
                <button type="button" onClick={() => setSamples(true)} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-medium whitespace-nowrap text-primary">
                  Try a sample account
                </button>
              )}
              <p className="text-[13px] text-muted">
                By continuing you agree to our{" "}
                <Link href="/terms" className="underline underline-offset-2 hover:text-ink">
                  Terms
                </Link>{" "}
                and{" "}
                <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">
                  Privacy notice
                </Link>
                .
              </p>
              <p className="text-[13px] text-muted">
                {mode === "signin" ? (
                  <>
                    New to NaijaPlate?{" "}
                    <Link href="/signup" className="inline-flex min-h-11 items-center font-medium text-primary">
                      Create an account
                    </Link>
                  </>
                ) : (
                  <>
                    Have an account?{" "}
                    <Link href="/signin" className="inline-flex min-h-11 items-center font-medium text-primary">
                      Sign in
                    </Link>
                  </>
                )}
              </p>
            </div>
          </div>
        </main>
      </div>

      <aside aria-hidden className={cx("relative hidden overflow-hidden rounded-[28px] lg:flex lg:flex-col", mode === "signin" ? "bg-[#0f1b33]" : "bg-[#e6b452]")}>
        <div className="flex flex-col gap-2 px-10 pt-10">
          <p className={cx("text-[clamp(20px,3svh,26px)] leading-snug font-semibold", mode === "signin" ? "text-white" : "text-ink")}>
            {mode === "signin" ? "Your table is set." : "Bring your stall online."}
          </p>
          <p className={cx("max-w-md text-[15px]", mode === "signin" ? "text-white/70" : "text-ink/75")}>
            {mode === "signin"
              ? "Today's plan, your shop and your settings are where you left them."
              : "Eat well on a budget, or put your menu in front of people nearby. Free to use."}
          </p>
        </div>
        <div className="flex min-h-0 flex-1 items-end justify-center px-10 pb-8">
          <div className="w-full max-w-[min(440px,58svh)]">{mode === "signin" ? <SigninArt /> : <SignupArt />}</div>
        </div>
      </aside>

      {samples && <SampleAccountsDialog onClose={() => setSamples(false)} onEnter={go} />}
    </div>
  );
}
