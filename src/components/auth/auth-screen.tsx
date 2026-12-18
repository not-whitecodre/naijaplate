"use client";

import { toast } from "@/components/toast";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { SessionUser } from "@/lib/contract";
import { Wordmark } from "@/components/brand";
import { cx } from "@/components/cx";
import { Icon, type IconName } from "@/components/icons";
import { canVisit, nextLabelFor, nextPathFor, postJson, useSession } from "@/components/session";
import { IlorinNetwork } from "@/components/site/ilorin-network";
import { buttonClass } from "@/components/ui/button";
import { CodeStep } from "./code-step";
import { SampleAccountsDialog } from "./sample-accounts";

/*
  Sign in (/signin, "Welcome back") and sign up (/signup, "Create your
  account") share this screen. Sign up asks first what you came for and
  carries it through as ?as=eater|vendor so /welcome can skip the question.
  Left: the card. Right (lg+): our own animated Ilorin network.
*/

type Mode = "signin" | "signup";
type As = "eater" | "vendor";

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

const GOALS: { as: As; icon: IconName; title: string; detail: string }[] = [
  { as: "eater", icon: "plate", title: "I want to eat well", detail: "A daily meal plan from vendors near you" },
  { as: "vendor", icon: "store", title: "I sell food", detail: "Put your menu in front of people nearby" },
];

function GoalChoice({ onPick }: { onPick: (as: As) => void }) {
  return (
    <ul className="flex flex-col gap-3">
      {GOALS.map((g) => (
        <li key={g.as}>
          <button
            type="button"
            onClick={() => onPick(g.as)}
            className="flex w-full items-center gap-4 rounded-card border border-line bg-surface p-4 text-left whitespace-normal transition-colors hover:border-primary active:border-primary"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-tint text-primary">
              <Icon name={g.icon} size={22} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-medium">{g.title}</span>
              <span className="text-sm text-muted">{g.detail}</span>
            </span>
            <Icon name="arrow-right" className="text-muted" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function AuthCard({ mode, as, next, onDone }: { mode: Mode; as: As | null; next: string | null; onDone: (u: SessionUser) => void }) {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"start" | "code">("start");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const after = next ?? (as ? `/welcome?as=${as}` : null);
  const googleHref = `/api/auth/google${after ? `?next=${encodeURIComponent(after)}` : ""}`;

  async function send(e?: FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await postJson("/api/auth/email/start", { email: email.trim() });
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
        onVerified={onDone}
        onResend={() => postJson("/api/auth/email/start", { email: email.trim() }).then(() => void toast("New code sent."))}
        onChangeEmail={() => setStep("start")}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <a href={googleHref} className={buttonClass({ variant: "secondary", size: "lg", block: true, className: "gap-3 whitespace-nowrap" })}>
        <GoogleG />
        Continue with Google
      </a>
      <div className="flex items-center gap-4 text-sm text-muted" aria-hidden>
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <form onSubmit={(e) => void send(e)} className="flex flex-col gap-3" noValidate>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Email</span>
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
            className="min-h-12 rounded-control border border-line-strong bg-surface px-4 text-base placeholder:text-muted/70 focus:border-primary focus:ring-3 focus:ring-primary/20 focus:outline-none"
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
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-control bg-ink px-5 font-medium whitespace-nowrap text-white hover:bg-ink/90 disabled:opacity-50"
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
  const [as, setAs] = useState<As | null>(asParam === "eater" || asParam === "vendor" ? asParam : null);
  const [samples, setSamples] = useState(params.get("sample") === "1");
  const { state } = useSession();
  const signedIn = state.kind === "ready" ? state.user : null;

  function go(user: SessionUser) {
    if (next && canVisit(user, next)) return router.push(next);
    if (user.role === null && as) return router.push(`/welcome?as=${as}`);
    router.push(nextPathFor(user));
  }

  const choosing = mode === "signup" && !as && !signedIn;
  const goal = GOALS.find((g) => g.as === as);

  return (
    <div className="grid min-h-svh lg:h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-4 lg:p-4">
      <div className="flex min-h-svh flex-col lg:min-h-0">
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 px-5 lg:px-6">
          <Link href="/" className="inline-flex min-h-11 items-center rounded-lg" aria-label="NaijaPlate home">
            <Wordmark compact />
          </Link>
          <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium whitespace-nowrap text-primary">
            <Icon name="arrow-left" size={16} />
            Back to home
          </Link>
        </header>

        <main className="flex flex-1 flex-col items-center justify-center px-5 py-8 lg:py-4">
          <div className="flex w-full max-w-[400px] flex-col gap-6">
            <div className="flex flex-col gap-2 text-center">
              <h1 className="text-[30px] leading-tight font-semibold lg:text-[clamp(28px,4.4svh,36px)]">
                {mode === "signin" ? "Welcome back" : "Create your account"}
              </h1>
              <p className="text-[16px] text-muted">
                {mode === "signin"
                  ? "Sign in to your meal plan or your shop."
                  : choosing
                    ? "First, what brings you to NaijaPlate?"
                    : "Free to use. One tap with Google, or a code by email."}
              </p>
            </div>

            {googleFailed && (
              <p role="alert" className="flex items-start gap-2 rounded-control bg-danger-tint px-4 py-3 text-[15px] text-danger">
                <Icon name="alert" size={18} className="mt-0.5" />
                <span>Google sign-in didn&apos;t work. Try again, or use your email.</span>
              </p>
            )}

            {signedIn ? (
              <div className="flex flex-col gap-4 rounded-card border border-primary/20 bg-primary-tint p-5">
                <p className="flex items-center gap-2 text-[15px]">
                  <Icon name="check" className="shrink-0 text-primary" />
                  <span>
                    You&apos;re signed in as <span className="font-medium">{signedIn.displayName}</span>
                  </span>
                </p>
                <Link href={next && canVisit(signedIn, next) ? next : nextPathFor(signedIn)} className={buttonClass({ size: "lg", block: true, className: "whitespace-nowrap" })}>
                  {nextLabelFor(signedIn)}
                  <Icon name="arrow-right" />
                </Link>
              </div>
            ) : choosing ? (
              <GoalChoice onPick={setAs} />
            ) : (
              <div className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5 shadow-[0_24px_48px_-36px_rgba(15,27,51,.45)] sm:p-6">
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
                <AuthCard mode={mode} as={as} next={next} onDone={go} />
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

      <aside aria-hidden className={cx("relative hidden overflow-hidden rounded-[28px] bg-[#0b1530] lg:flex lg:flex-col")}>
        <div className="flex flex-1 items-center justify-center p-8">
          <div className="w-full max-w-[min(560px,70svh)]">
            <IlorinNetwork />
          </div>
        </div>
        <div className="flex flex-col gap-1.5 px-10 pb-10 text-white">
          <p className="text-[clamp(20px,3svh,26px)] leading-snug font-semibold">Lunch moves when the jollof runs out.</p>
          <p className="max-w-md text-[15px] text-white/70">Vendors mark dishes sold out; plans nearby find the next best plate. Sample vendors around Ilorin.</p>
        </div>
      </aside>

      {samples && <SampleAccountsDialog onClose={() => setSamples(false)} onEnter={go} />}
    </div>
  );
}
