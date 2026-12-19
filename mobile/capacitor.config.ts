import type { CapacitorConfig } from "@capacitor/cli";

// The Android app is a native shell around the live site: one codebase, always up to date.
// The site recognises the app by the "NaijaPlateApp" part of the user agent and adjusts a few things (see README.md).
const config: CapacitorConfig = {
  appId: "app.vercel.naijaplate",
  appName: "NaijaPlate",
  webDir: "www",
  appendUserAgent: "NaijaPlateApp/1.0",
  server: {
    url: "https://naijaplate.vercel.app/open?source=app", // the server redirects to the right screen, so no wrong page flashes first
    errorPath: "offline.html", // shown by the shell itself when the site cannot be reached
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
    backgroundColor: "#f5f7fb",
  },
  plugins: {
    // The splash stays until MainActivity sees the first page appear; 6 seconds is only the safety limit if that never happens.
    SplashScreen: { launchShowDuration: 6000, launchAutoHide: true, launchFadeOutDuration: 250, backgroundColor: "#1f4fd8", showSpinner: false, androidScaleType: "CENTER_INSIDE" },
    // MainActivity.java leaves room for the system bars itself, so the web view is never drawn under them.
    SystemBars: { insetsHandling: "disable" },
  },
};

export default config;
