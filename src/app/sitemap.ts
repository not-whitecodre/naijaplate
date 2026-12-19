import type { MetadataRoute } from "next";

const SITE = "https://naijaplate.vercel.app";

// The public pages only. Vendor shop pages change often and have their own address, so they are not listed here.
const PAGES: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/for-eaters", priority: 0.8 },
  { path: "/for-vendors", priority: 0.8 },
  { path: "/for-suppliers", priority: 0.8 },
  { path: "/how-it-works", priority: 0.7 },
  { path: "/market", priority: 0.7 },
  { path: "/about", priority: 0.5 },
  { path: "/guide", priority: 0.5 },
  { path: "/privacy", priority: 0.3 },
  { path: "/terms", priority: 0.3 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((p) => ({ url: `${SITE}${p.path}`, priority: p.priority }));
}
