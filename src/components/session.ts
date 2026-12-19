"use client";

// Client-side session helpers. The session is an httpOnly cookie, so the
// browser only learns who is signed in from GET /api/session.

import { useCallback, useEffect, useState } from "react";
import type { ApiError, SessionUser } from "@/lib/contract";

export async function readJson<T>(res: Response): Promise<T> {
  const body = (await res.json().catch(() => null)) as T | ApiError | null;
  if (!res.ok) {
    const message =
      body && typeof body === "object" && "error" in body ? body.error : `Request failed (${res.status})`;
    throw Object.assign(new Error(message), { status: res.status });
  }
  return body as T;
}

export function postJson<T>(url: string, data: unknown) {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  }).then((r) => readJson<T>(r));
}

export function sendJson<T>(url: string, method: "PATCH" | "DELETE" | "POST", data?: unknown) {
  return fetch(url, {
    method,
    headers: data === undefined ? undefined : { "Content-Type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data),
  }).then((r) => readJson<T>(r));
}

/** A vendor who has finished setting up (the seller dashboard's guard). */
export const isReadyVendor = (u: SessionUser) => u.role === "vendor" && !u.needsOnboarding;
export const isReadySupplier = (u: SessionUser) => u.role === "supplier" && !u.needsOnboarding;

/** Where a signed-in person belongs right now. */
export function nextPathFor(user: SessionUser): string {
  if (user.role === null) return "/welcome";
  if (user.needsOnboarding) {
    if (user.role === "eater") return "/onboarding/eater";
    if (user.role === "vendor") return "/vendor/intake";
    if (user.role === "supplier") return "/supplier/setup";
  }
  if (user.role === "eater") return "/plan";
  if (user.role === "vendor") return "/vendor";
  if (user.role === "supplier") return "/supplier";
  return "/";
}

/** Whether this person may open `path` now (used to honour ?next= after sign-in). */
export function canVisit(user: SessionUser, path: string): boolean {
  const home = nextPathFor(user);
  if (path === home || path === "/market" || path.startsWith("/vendors/")) return true;
  if (user.role === null || user.needsOnboarding) return false;
  if (path === "/account") return true;
  const eater = ["/plan", "/around-me", "/profile", "/vendors/"];
  const vendor = ["/vendor", "/vendor/", "/vendors/"];
  const supplier = ["/supplier", "/supplier/"];
  const allowed = user.role === "eater" ? eater : user.role === "vendor" ? vendor : user.role === "supplier" ? supplier : [];
  return allowed.some((p) => path === p || (p.endsWith("/") && path.startsWith(p)));
}

export function nextLabelFor(user: SessionUser): string {
  const path = nextPathFor(user);
  if (path === "/plan") return "Go to today's plan";
  if (path === "/vendor") return "Go to my shop";
  if (path === "/") return "Continue";
  return "Finish setting up";
}

export type SessionState =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "ready"; user: SessionUser | null };

/** Tell every useSession() on the page to re-read the session (after a name or email change). */
export function sessionChanged() {
  window.dispatchEvent(new Event("np-session-changed"));
}

export function useSession() {
  const [state, setState] = useState<SessionState>({ kind: "loading" });

  const refresh = useCallback(async () => {
    try {
      const user = await fetch("/api/session", { cache: "no-store" }).then((r) => readJson<SessionUser | null>(r));
      setState({ kind: "ready", user });
    } catch {
      setState({ kind: "error" });
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
    const again = () => void refresh();
    window.addEventListener("np-session-changed", again);
    return () => window.removeEventListener("np-session-changed", again);
  }, [refresh]);

  return { state, refresh, setState };
}
