import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { Toaster } from "@/components/toast";
import { RegisterServiceWorker } from "@/components/pwa";
import "./globals.css";

// Both fonts are under the SIL Open Font License 1.1 (logged in AGENT-LOG.md).
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://naijaplate.vercel.app"),
  title: {
    default: "NaijaPlate",
    template: "%s · NaijaPlate",
  },
  description:
    "A simple tool for food vendors: set up your menu by typing it or taking a photo, keep it true with one tap. An AI agent plans balanced meals on a budget for the people who eat from them.",
  applicationName: "NaijaPlate",
  appleWebApp: { capable: true, title: "NaijaPlate", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  // Defaults for every page; public pages add their own url, title and description (components/seo.ts).
  openGraph: { type: "website", siteName: "NaijaPlate", locale: "en_NG" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#1f4fd8",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-NG"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {/* Apply the collapsed sidebar before first paint, so nothing jumps. */}
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem("np-rail")==="1")document.documentElement.dataset.rail=""}catch(e){}` }} />
        {/* Inside the Android app (its WebView adds NaijaPlateApp/x to the user agent): app-only CSS, before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: `if(/NaijaPlateApp\\//.test(navigator.userAgent)){var d=document.documentElement;d.dataset.app="android";if(location.pathname==="/")d.dataset.home=""}` }} />
        <div className="flex flex-1 flex-col">{children}</div>
        <RegisterServiceWorker />
        <Toaster />
      </body>
    </html>
  );
}
