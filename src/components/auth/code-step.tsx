"use client";

import { useEffect, useRef, useState } from "react";
import type { SessionUser } from "@/lib/contract";
import { postJson } from "@/components/session";

/*
  Six single-digit boxes: numeric keypad, paste fills all six, backspace
  steps back, submits on the sixth digit. Resend after 30 s.
*/
export function CodeStep<T = SessionUser>({
  email,
  onVerified,
  onResend,
  onChangeEmail,
  verifyPath = "/api/auth/email/verify",
  changeLabel = "Use a different email",
  initialWait = 30,
  googleHint = false,
}: {
  /** Seconds left before Resend (a restored step keeps counting from when the code was sent). */
  initialWait?: number;
  /** Mention Google as the other way in (only where that button is shown). */
  googleHint?: boolean;
  email: string;
  /** Where the code is checked: sign-in by default, or an email change. */
  verifyPath?: string;
  changeLabel?: string;
  onVerified: (result: T) => void;
  onResend: () => Promise<void>;
  onChangeEmail: () => void;
}) {
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(initialWait);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => boxes.current[0]?.focus(), []);
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  // A ref, not state: two pastes in the same tick must not send two verifies.
  const sending = useRef(false);
  async function verify(code: string) {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    try {
      onVerified(await postJson<T>(verifyPath, { email, code }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "That code didn't work. Try again.");
      setDigits(Array(6).fill(""));
      setBusy(false);
      sending.current = false;
      requestAnimationFrame(() => boxes.current[0]?.focus());
    }
  }

  function fill(from: number, text: string) {
    const clean = text.replace(/\D/g, "").slice(0, 6 - from);
    if (!clean) return;
    const next = [...digits];
    clean.split("").forEach((d, i) => (next[from + i] = d));
    setDigits(next);
    const end = Math.min(from + clean.length, 5);
    boxes.current[end]?.focus();
    if (next.every(Boolean)) void verify(next.join(""));
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-lg font-semibold">Check your email</h2>
        <p className="text-[15px] text-muted">
          We sent a 6-digit code to
          <span className="block font-medium [overflow-wrap:anywhere] text-ink">{email}</span>
        </p>
      </div>
      <div role="group" aria-label="6-digit code" className="grid grid-cols-6 gap-2">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              boxes.current[i] = el;
            }}
            value={d}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            pattern="[0-9]*"
            maxLength={6}
            disabled={busy}
            aria-label={`Digit ${i + 1}`}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "");
              if (v.length > 1) return fill(i, v);
              const next = [...digits];
              next[i] = v;
              setDigits(next);
              if (v && i < 5) boxes.current[i + 1]?.focus();
              if (next.every(Boolean)) void verify(next.join(""));
            }}
            onPaste={(e) => {
              e.preventDefault();
              fill(i, e.clipboardData.getData("text"));
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !digits[i] && i > 0) boxes.current[i - 1]?.focus();
            }}
            className="aspect-square w-full min-w-0 rounded-control border border-line-strong bg-surface text-center font-display text-2xl font-semibold tabular-nums focus:border-primary focus:outline-none focus-visible:ring-3 focus-visible:ring-primary/25 disabled:opacity-60"
          />
        ))}
      </div>
      {/* Compact like the rest of the auth card; the spinner keeps the button's width. */}
      <button
        type="button"
        disabled={busy || !digits.every(Boolean)}
        aria-busy={busy || undefined}
        onClick={() => void verify(digits.join(""))}
        className="relative inline-flex h-11 w-full items-center justify-center rounded-control bg-ink px-4 text-sm font-medium text-white transition-[background-color,transform] duration-150 hover:bg-ink/90 active:scale-[0.98] disabled:bg-line disabled:text-muted disabled:active:scale-100 lg:h-10"
      >
        <span className={busy ? "invisible" : undefined}>Verify</span>
        {busy && (
          <span aria-hidden className="absolute inset-0 grid place-items-center">
            <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" />
          </span>
        )}
      </button>
      <div aria-live="polite" className="-my-2 text-sm empty:hidden">
        {busy && <p className="text-muted">Verifying…</p>}
        {error && (
          <p role="alert" className="font-medium text-danger">
            {error}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <button
          type="button"
          disabled={wait > 0 || busy}
          onClick={async () => {
            setError(null);
            try {
              await onResend();
              setWait(30);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Couldn't resend the code.");
            }
          }}
          className="inline-flex min-h-11 items-center font-medium whitespace-nowrap text-primary disabled:text-muted"
        >
          {wait > 0 ? `Resend code in ${wait}s` : "Resend code"}
        </button>
        <button type="button" onClick={onChangeEmail} className="inline-flex min-h-11 items-center font-medium whitespace-nowrap text-primary">
          {changeLabel}
        </button>
      </div>
      <p className="text-[13px] text-muted">{googleHint ? "No email? Check spam, or continue with Google." : "No email? Check your spam folder."}</p>
    </div>
  );
}
