import type { MetadataRoute } from "next";

const SITE = "https://naijaplate.vercel.app";

// Public pages may be found; the signed-in screens, the API and the app's launch redirect may not.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/plan", "/vendor$", "/vendor/", "/supplier", "/account", "/onboarding", "/welcome", "/open", "/auth/", "/profile", "/design"] }],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
