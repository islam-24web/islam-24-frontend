import type { JSX } from "react";
import Link from "next/link";
import type { Footer, NavLink, SocialLink } from "@/types/strapi";
import BrandLogo from "@/components/layout/BrandLogo";

interface Props {
  footer: Footer | null;
}

const SOCIAL_ICONS: Record<SocialLink["platform"], JSX.Element> = {
  twitter: (
    <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  ),
  facebook: (
    <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
    </svg>
  ),
  instagram: (
    <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.636.416 1.363.465 2.427.048 1.067.06 1.407.06 4.123v.08c0 2.643-.012 2.987-.06 4.043-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.636.247-1.363.416-2.427.465-1.067.048-1.407.06-4.123.06h-.08c-2.643 0-2.987-.012-4.043-.06-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.636-.416-1.363-.465-2.427-.047-1.024-.06-1.379-.06-3.808v-.63c0-2.43.013-2.784.06-3.808.049-1.064.218-1.791.465-2.427a4.902 4.902 0 011.153-1.772A4.902 4.902 0 015.45 2.525c.636-.247 1.363-.416 2.427-.465C8.901 2.013 9.256 2 11.685 2h.63zM12 6.865a5.135 5.135 0 110 10.27 5.135 5.135 0 010-10.27zm0 1.802a3.333 3.333 0 100 6.666 3.333 3.333 0 000-6.666zm5.338-3.205a1.2 1.2 0 110 2.4 1.2 1.2 0 010-2.4z" />
    </svg>
  ),
  linkedin: (
    <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  ),
  youtube: (
    <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  ),
  tiktok: (
    <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
    </svg>
  ),
  github: (
    <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  ),
};

const APP_FOOTER_LINKS: NavLink[] = [
  { id: -2401, name: "سباق الفردوس الأعلى", url: "/apps/sibaq", is_external: false },
  { id: -2402, name: "العالِم الصغير", url: "/apps/saghir-scientist", is_external: false },
  { id: -2403, name: "فَأَتْبَعَ سَبَبًا || Follow The Way", url: "/apps/sabab", is_external: false },
];

function normalizeFooterUrl(url: string) {
  const normalized = url.replace(/\/+$/, "");
  return normalized || "/";
}

function normalizeFooterLink(link: NavLink): NavLink {
  if (normalizeFooterUrl(link.url) !== "/apps/sabab") return link;

  return {
    ...link,
    name: "فَأَتْبَعَ سَبَبًا || Follow The Way",
  };
}

export default function SiteFooter({ footer }: Props) {
  const description = footer?.description;
  const sections = (footer?.sections ?? []).map((section) => ({
    ...section,
    links: section.links.map(normalizeFooterLink),
  }));
  const flatLinks = (footer?.links ?? []).map(normalizeFooterLink);
  const social = footer?.social_links ?? [];
  const copyright = footer?.copyright_text;
  const year = new Date().getFullYear();
  const existingUrls = new Set([
    ...sections.flatMap((section) => section.links.map((link) => normalizeFooterUrl(link.url))),
    ...flatLinks.map((link) => normalizeFooterUrl(link.url)),
  ]);
  const missingAppLinks = APP_FOOTER_LINKS.filter(
    (link) => !existingUrls.has(normalizeFooterUrl(link.url))
  );
  const appsSectionIndex = sections.findIndex((section) =>
    section.links.some((link) => normalizeFooterUrl(link.url).startsWith("/apps/"))
  );
  const footerSections = missingAppLinks.length === 0
    ? sections
    : appsSectionIndex >= 0
      ? sections.map((section, index) =>
          index === appsSectionIndex
            ? { ...section, links: [...section.links, ...missingAppLinks] }
            : section
        )
      : [
          ...sections,
          { id: -2400, title: "تطبيقاتنا", links: missingAppLinks },
        ];
  const footerFlatLinks = missingAppLinks.length > 0
    ? [...flatLinks, ...missingAppLinks]
    : flatLinks;

  const useGrid = footerSections.length > 0;

  return (
    <footer className="footer-shell mt-16">
      <div className="max-w-7xl mx-auto px-4 py-12">
        {useGrid ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <BrandLogo tagline={null} className="mb-3" />
              {description && (
                <p className="footer-muted text-xs leading-relaxed">{description}</p>
              )}
              {social.length > 0 && (
                <div className="flex items-center gap-3 mt-4">
                  {social.map((s) => (
                    <a
                      key={s.platform + s.url}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.platform}
                      className="footer-link transition-colors"
                    >
                      {SOCIAL_ICONS[s.platform]}
                    </a>
                  ))}
                </div>
              )}
            </div>

            {footerSections.map((section) => (
              <div key={section.id}>
                <h4 className="footer-heading font-bold mb-3 text-sm">{section.title}</h4>
                <ul className="space-y-1.5">
                  {section.links.map((link) => (
                    <li key={link.id}>
                      <Link
                        href={link.url}
                        target={link.is_external ? "_blank" : undefined}
                        rel={link.is_external ? "noopener noreferrer" : undefined}
                        className="footer-link text-xs transition-colors"
                      >
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-6 text-center">
            <BrandLogo tagline={null} />

            {description && (
              <p className="footer-muted text-sm max-w-xl leading-relaxed">{description}</p>
            )}

            {footerFlatLinks.length > 0 && (
              <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 max-w-3xl">
                {footerFlatLinks.map((link) => (
                  <Link
                    key={link.id}
                    href={link.url}
                    target={link.is_external ? "_blank" : undefined}
                    rel={link.is_external ? "noopener noreferrer" : undefined}
                    className="footer-link text-sm transition-colors"
                  >
                    {link.name}
                  </Link>
                ))}
              </nav>
            )}

            {social.length > 0 && (
              <div className="flex items-center gap-3">
                {social.map((s) => (
                  <a
                    key={s.platform + s.url}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.platform}
                    className="footer-link transition-colors"
                  >
                    {SOCIAL_ICONS[s.platform]}
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mt-10 border-t border-white/10 pt-6 text-center">
          <p className="footer-muted text-xs">
            {copyright || `© ${year} إسلام 24 — جميع الحقوق محفوظة`}
          </p>
          <p className="text-white/45 text-xs mt-1">
            ﴿ وَمَا تَوْفِيقِي إِلَّا بِاللَّهِ ۚ عَلَيْهِ تَوَكَّلْتُ وَإِلَيْهِ أُنِيبُ ﴾
          </p>
        </div>
      </div>
    </footer>
  );
}
