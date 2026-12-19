"use client";

import { useEffect } from "react";

/** Registers the service worker (production only, so dev reloads stay simple). */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    // The Android app has its own offline page for failed loads: a service worker would answer first and hide it.
    if (document.documentElement.hasAttribute("data-app")) {
      void navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => void r.unregister()));
      return;
    }
    if (process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => undefined);
  }, []);
  return null;
}
