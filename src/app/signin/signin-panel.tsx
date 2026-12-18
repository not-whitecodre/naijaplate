"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { SessionUser } from "@/lib/contract";
import { DemoSwitcher } from "@/components/demo-switcher";
import { Icon } from "@/components/icons";
import { canVisit, nextLabelFor, nextPathFor, useSession } from "@/components/session";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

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

export function SigninPanel() {
  const params = useSearchParams();
  const router = useRouter();
  const next = safeNext(params.get("next"));
  const googleFailed = params.get("error") === "google";
  const [sampleOpen, setSampleOpen] = useState(googleFailed || params.get("sample") === "1");

  const googleHref = `/api/auth/google${next ? `?next=${encodeURIComponent(next)}` : ""}`;

  function afterSample(user: SessionUser) {
    // A sample account is always set up already; respect `next` only if
    // it is where this account belongs anyway.
    router.push(next && canVisit(user, next) ? next : nextPathFor(user));
  }

  const { state } = useSession();
  const signedIn = state.kind === "ready" ? state.user : null;

  return (
    <div className="flex flex-col gap-8">
      {signedIn && (
        <div className="flex flex-col gap-4 rounded-card border border-primary/20 bg-primary-tint p-5">
          <p className="flex items-center gap-2 text-[15px]">
            <Icon name="check" className="text-primary" />
            <span>
              You&apos;re signed in as <span className="font-medium">{signedIn.displayName}</span>
            </span>
          </p>
          <Link
            href={next && canVisit(signedIn, next) ? next : nextPathFor(signedIn)}
            className={buttonClass({ size: "lg", block: true })}
          >
            {nextLabelFor(signedIn)}
            <Icon name="arrow-right" />
          </Link>
        </div>
      )}

      {googleFailed && (
        <p role="alert" className="flex items-start gap-2 rounded-control bg-danger-tint px-4 py-3 text-[15px] text-danger">
          <Icon name="alert" size={18} className="mt-0.5" />
          <span>Google sign-in didn&apos;t work. Try again, or try a sample account.</span>
        </p>
      )}

      <div className="flex flex-col gap-3">
        <a href={googleHref} className={buttonClass({ variant: "secondary", size: "lg", block: true, className: "gap-3" })}>
          <GoogleG />
          Continue with Google
        </a>
        <p className="text-center text-sm text-muted">New here? The same button creates your account.</p>
      </div>

      <div className="flex items-center gap-4 text-sm text-muted" aria-hidden>
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>

      <section aria-labelledby="sample-h" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <h2 id="sample-h" className="text-lg font-medium">
            Try a sample account
          </h2>
          <p className="text-[15px] leading-relaxed text-muted">
            No sign-in needed. Sample accounts use sample data: fictional people and vendors in Ilorin.
          </p>
        </div>
        {sampleOpen ? (
          <DemoSwitcher onSwitched={afterSample} />
        ) : (
          <button
            type="button"
            onClick={() => setSampleOpen(true)}
            className={buttonClass({ variant: "ghost", block: true, className: "border border-dashed border-line-strong" })}
          >
            Show sample accounts
            <Icon name="chevron-right" />
          </button>
        )}
      </section>
    </div>
  );
}
