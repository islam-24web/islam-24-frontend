import { GoogleAnalytics, GoogleTagManager } from "@next/third-parties/google";
import type { Metadata, Viewport } from "next";
import { Amiri_Quran, IBM_Plex_Sans_Arabic, Noto_Naskh_Arabic } from "next/font/google";
import { DEFAULT_OG_IMAGE, SITE_NAME_AR, getSiteUrl } from "@/lib/seo/site";
import SiteHeader from "@/components/chrome/SiteHeader";
import SiteFooter from "@/components/chrome/SiteFooter";
import ThemeScript from "@/components/chrome/ThemeScript";
import AudioProvider from "@/components/media/AudioProvider";
import PersistentPlayer from "@/components/media/PersistentPlayer";
import OfflineNotice from "@/components/chrome/OfflineNotice";
import { getSectionPresence, listExistingTrustPages } from "@/lib/content/queries";
import "./globals.css";
import "./reader.css";

// UI face (OFL), reading face (OFL), and a Qur'anic face (OFL) used only on
// verbatim passages — not preloaded, so other pages never download it.
const ui = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600", "700"], variable: "--font-ui", display: "swap" });
const reading = Noto_Naskh_Arabic({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-reading", display: "swap" });
const quran = Amiri_Quran({ subsets: ["arabic"], weight: "400", variable: "--font-quran", display: "swap", preload: false });

const SITE_URL = getSiteUrl();
const QA = process.env.NEXT_PUBLIC_QA_FIXTURES === "1";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f2e8" },
    { media: "(prefers-color-scheme: dark)", color: "#111512" },
  ],
};

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: SITE_NAME_AR, template: `%s | ${SITE_NAME_AR}` },
    openGraph: {
      type: "website",
      locale: "ar_AR",
      siteName: SITE_NAME_AR,
      images: [{ url: DEFAULT_OG_IMAGE.url, width: DEFAULT_OG_IMAGE.width, height: DEFAULT_OG_IMAGE.height }],
    },
    twitter: { card: "summary_large_image" },
    ...(QA ? { robots: { index: false, follow: false } } : {}),
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [presence, trustPages] = await Promise.all([getSectionPresence(), listExistingTrustPages()]);
  return (
    <html lang="ar" dir="rtl" className={`${ui.variable} ${reading.variable} ${quran.variable}`} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="r-body min-h-screen flex flex-col">
        {!QA && <GoogleTagManager gtmId="GTM-PHJ2X8ZN" />}
        <a href="#main" className="r-skip">تخطَّ إلى المحتوى</a>
        {QA && <div className="r-banner-qa" role="note">نسخة اختبار محلية ببيانات تجريبية — ليست للنشر</div>}
        <AudioProvider>
          <SiteHeader presence={presence} />
          <main id="main" tabIndex={-1} className="flex-1">{children}</main>
          <SiteFooter pages={trustPages} hasSources={presence.sources} />
          <PersistentPlayer />
          <OfflineNotice />
        </AudioProvider>
        {!QA && <GoogleAnalytics gaId="G-148QLR48P0" />}
      </body>
    </html>
  );
}
