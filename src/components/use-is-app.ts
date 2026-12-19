"use client";

import { useEffect, useState } from "react";

/** True inside the Android app. Reads the attribute the root layout sets before paint; false on the server and first render. */
export function useIsApp() {
  const [app, setApp] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setApp(document.documentElement.hasAttribute("data-app")), []);
  return app;
}

export const isAppNow = () => typeof document !== "undefined" && document.documentElement.hasAttribute("data-app");
