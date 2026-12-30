import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Space_Grotesk, DM_Sans, Geist_Mono, Caveat } from "next/font/google";
import { profile } from "@/content/profile";
import { UnregisterServiceWorker } from "@/components/UnregisterServiceWorker";
import { GuohuaBackground } from "@/components/shared/GuohuaBackground";
import { MotionProvider } from "@/components/shared/MotionProvider";
import { DAYPART_BOOT_SCRIPT } from "@/lib/daypart";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const dmSans = DM_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

// Only the polaroid captions far down the page use it, so it isn't preloaded:
// 73 KB that would otherwise compete with the hero's critical requests.
const caveat = Caveat({
  variable: "--font-handwritten",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(profile.siteUrl),
  title: `${profile.name.en}`,
  description: profile.bio.intro,
  icons: {
    icon: "/logos/logo.png",
    shortcut: "/logos/logo.png",
    apple: "/logos/logo.png",
  },
  openGraph: {
    title: `${profile.name.en}`,
    description: profile.bio.intro,
    type: "website",
    images: [{ url: "/logos/logo.png" }],
  },
};

// Tints the mobile browser chrome to match --surface.
export const viewport: Viewport = {
  themeColor: "#f8f7f4",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // data-daypart is set by the boot script before React hydrates.
    <html
      lang="en"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${dmSans.variable} ${geistMono.variable} ${caveat.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: DAYPART_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-full">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[1100] focus:rounded-lg focus:border focus:border-[var(--glass-border-hover)] focus:bg-[var(--surface)] focus:px-4 focus:py-2.5 focus:font-mono focus:text-[13px] focus:text-[var(--brand-ink)] focus:shadow-[var(--glass-shadow)]"
        >
          Skip to content
        </a>
        <UnregisterServiceWorker />
        <GuohuaBackground />
        <MotionProvider>
          <div className="relative z-10">{children}</div>
        </MotionProvider>
        <Analytics />
      </body>
    </html>
  );
}
