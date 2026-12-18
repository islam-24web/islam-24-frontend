import { GoogleAnalytics, GoogleTagManager } from '@next/third-parties/google';
import type { Metadata } from "next";
import { Instrument_Serif, Noto_Kufi_Arabic } from "next/font/google";
import { getNavigation, getFooter } from "@/lib/api";
import { DEFAULT_OG_IMAGE, SITE_NAME_AR, getSiteUrl } from "@/lib/seo/site";
import { JsonLd } from "@/lib/seo/schema/core";
import { buildOrganization } from "@/lib/seo/schema/organization";
import { buildWebsite } from "@/lib/seo/schema/website";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import ThemeScript from "@/components/theme/ThemeScript";
import { getSectionPresence } from "@/lib/content/queries";
import type { NavItem } from "@/types/strapi";
import "./globals.css";
import "./(reader)/reader.css";

const sans = Noto_Kufi_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});
const serif = Instrument_Serif({ subsets: ["latin"], weight: ["400"], variable: "--font-serif", display: "swap" });
const SITE_URL = getSiteUrl();

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: SITE_NAME_AR, template: `%s | ${SITE_NAME_AR}` },
    description: "موقع إسلامي شامل: القرآن الكريم، الحديث النبوي، الفقه، السيرة، أسماء الله الحسنى، الأدعية والأذكار",
    openGraph: {
      type: "website",
      locale: "ar_EG",
      siteName: SITE_NAME_AR,
      images: [{ url: DEFAULT_OG_IMAGE.url, width: DEFAULT_OG_IMAGE.width, height: DEFAULT_OG_IMAGE.height }],
    },
    twitter: { card: "summary_large_image", images: [DEFAULT_OG_IMAGE.url] },
    // No site-wide robots tag: "index, follow" is the default, and forcing it
    // here also printed it on 404 pages next to Next's own "noindex".
  };
}

/** Reading sections appear in the menu only when they have published content; "saved" is always there. */
async function readerNavItem(): Promise<NavItem[]> {
  const presence = await getSectionPresence().catch(() => null);
  const link = (id: number, name: string, url: string) => ({ id, name, url, is_external: false });
  const sub = [
    ...(presence?.quran ? [link(9001, "مقاطع من القرآن", "/quran")] : []),
    ...(presence?.audio ? [link(9002, "استمع", "/audio")] : []),
    ...(presence?.videos ? [link(9003, "شاهد", "/videos")] : []),
    ...(presence?.journeys ? [link(9004, "الرحلات", "/journeys")] : []),
    ...(presence?.sources ? [link(9005, "المصادر", "/sources")] : []),
    link(9006, "المحفوظات", "/saved"),
  ];
  return [{ id: 9000, label: "للقراءة", href: null, is_external: false, highlight: false, sub_items: sub }];
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [navigation, footer, extraItems] = await Promise.all([getNavigation(), getFooter(), readerNavItem()]);
  return (
    <html lang="ar" dir="rtl" className={`${sans.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-screen flex flex-col bg-[color:var(--site-bg)] font-sans text-[color:var(--site-text)] antialiased transition-colors">
        <GoogleTagManager gtmId="GTM-PHJ2X8ZN" />
        <JsonLd graph={[buildOrganization(), buildWebsite()]} />
        <SiteHeader navigation={navigation} extraItems={extraItems} />
        <main className="flex-1">{children}</main>
        <SiteFooter footer={footer} />
        <GoogleAnalytics gaId="G-148QLR48P0" />
      </body>
    </html>
  );
}
