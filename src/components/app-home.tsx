"use client";

import { useEffect, useLayoutEffect } from "react";
import { useRouter } from "next/navigation";
import type { SessionUser } from "@/lib/contract";
import { nextPathFor, readJson } from "@/components/session";

/** On "/" inside the Android app: go straight to the person's place in the app (or sign-in). Does nothing on the web. */
export function AppHome() {
  const router = useRouter();
  // A tap on the logo inside the app is a client navigation (the layout script doesn't run again): hide before paint here too.
  useLayoutEffect(() => {
    const html = document.documentElement;
    if (html.hasAttribute("data-app")) html.setAttribute("data-home", "");
  }, []);
  useEffect(() => {
    const html = document.documentElement;
    if (!html.hasAttribute("data-app")) return;
    let done = false;
    const go = (path: string) => {
      if (done) return;
      done = true;
      router.replace(path);
    };
    fetch("/api/session", { cache: "no-store" })
      .then((r) => readJson<SessionUser | null>(r))
      .then((u) => go(u ? nextPathFor(u) : "/signin"))
      .catch(() => go("/signin"));
    return () => {
      html.removeAttribute("data-home");
    };
  }, [router]);
  return null;
}
