import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { RegisterServiceWorker } from "@/components/pwa";
import { SiteFooter } from "@/components/site-footer";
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
    "An AI agent plans balanced meals on your budget from food vendors around you, and vendors keep their menus fresh with one tap.",
  applicationName: "NaijaPlate",
  appleWebApp: { capable: true, title: "NaijaPlate", statusBarStyle: "default" },
  formatDetection: { telephone: false },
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
      className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <div className="flex flex-1 flex-col">{children}</div>
        <SiteFooter />
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
