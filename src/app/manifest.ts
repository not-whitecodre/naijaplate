import type { MetadataRoute } from "next";

// Installable app: home-screen icon, opens full screen like a native app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "NaijaPlate",
    short_name: "NaijaPlate",
    description: "Balanced meals on your budget from food vendors around you.",
    start_url: "/plan?source=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f5f7fb",
    theme_color: "#1f4fd8",
    lang: "en-NG",
    categories: ["food", "health", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Today's plan", url: "/plan?source=app", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Around me", url: "/around-me?source=app", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "My shop", url: "/vendor?source=app", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
