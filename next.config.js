const MEDIA_HOSTS = ["https://res.cloudinary.com", process.env.NEXT_PUBLIC_STRAPI_URL || ""].filter(Boolean).join(" ");
const CSP_REPORT_ONLY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  `media-src 'self' ${MEDIA_HOSTS}`,
  "font-src 'self'",
  "frame-src https://www.youtube-nocookie.com",
  "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "1337",
        pathname: "/uploads/**",
      },
      {
        protocol: "https",
        hostname: "**.amazonaws.com",
        pathname: "/**",
      },
      {
        // Add your production Strapi domain here
        protocol: "https",
        hostname: process.env.STRAPI_MEDIA_HOST || "localhost",
        pathname: "/uploads/**",
      },
{
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
    // No server-side image processing (see lib/image-loader.ts).
    loader: "custom",
    loaderFile: "./lib/image-loader.ts",
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },

  // Enable React strict mode
  reactStrictMode: true,

  // Don't advertise the framework in every response.
  poweredByHeader: false,

  // Logging for ISR revalidation during development
  logging: {
    fetches: {
      fullUrl: true,
    },
  },

  // Headers for security and caching
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
          // Report-Only first: observe violations in the browser console
          // before enforcing. No external report endpoint is configured.
          { key: "Content-Security-Policy-Report-Only", value: CSP_REPORT_ONLY },
        ],
      },
      {
        source: "/sitemap.xml",
        headers: [
          { key: "Cache-Control", value: "public, max-age=3600, s-maxage=3600" },
        ],
      },
    ];
  },

  // Redirects
  //
  // NOTE: www→apex canonicalization is done at the Vercel domain level
  // (Project → Settings → Domains: www.islam-24.com permanently redirects
  // to islam-24.com). Doing it here in next.config.js with a host matcher
  // collided with Vercel's own primary-domain redirect (apex→www, the
  // pre-fix state) and produced an infinite 307↔308 loop on every URL
  // — including /robots.txt — which broke Ahrefs/Google crawling. Always
  // canonicalize the host at exactly one layer, not both.
  async redirects() {
    return [
      {
        source: "/apps/sibaq-al-firdaws",
        destination: "/apps/sibaq",
        permanent: true,
      },
      {
        source: "/apps/sabab",
        destination: "/apps/sabab/index.html",
        permanent: false,
      },
      {
        source: "/home",
        destination: "/",
        permanent: true,
      },
      // Human-friendly topical aliases requested for LLM/AEO discovery.
      // They point at the canonical routes to avoid duplicate indexed pages.
      // /quran stays a redirect until the owner turns the Qur'an hub on
      // (QURAN_HUB=on at build time). Passage pages /quran/:ref are not
      // affected either way.
      ...(process.env.QURAN_HUB === "on"
        ? []
        : [{ source: "/quran", destination: "/category/quran-tafsir", permanent: true }]),
      {
        source: "/hadith",
        destination: "/category/hadith",
        permanent: true,
      },
      {
        source: "/articles",
        destination: "/blog",
        permanent: true,
      },
      // Asma Allah: old /article/name-NN-X → new /asma-allah/name-NN-X
      // Slug preserved (Phase C2 decision 6) so the path swap is mechanical.
      {
        source: "/article/:slug(name-\\d+-.+)",
        destination: "/asma-allah/:slug",
        permanent: true,
      },
      // Legacy URL patterns surfaced in Strapi-authored homepage tiles
      // and historical backlinks. Singular `/article/:slug` and
      // `/category/:slug` are the canonical routes.
      {
        source: "/articles/:slug",
        destination: "/article/:slug",
        permanent: true,
      },
      {
        source: "/categories/:slug",
        destination: "/category/:slug",
        permanent: true,
      },
      // Category slugs that were linked from the old hardcoded header but
      // never existed in Strapi (Ahrefs 404s). Point them at the real ones.
      { source: "/category/category", destination: "/category/adhkar", permanent: true },
      { source: "/category/addiction", destination: "/category/addiction-treatment", permanent: true },
      {
        source: "/category/masturbation-addiction",
        destination: "/category/masturbation-addiction-treatment",
        permanent: true,
      },
      { source: "/category/drug-addiction", destination: "/category/addiction-treatment", permanent: true },
      { source: "/category/phone-addiction", destination: "/category/addiction-treatment", permanent: true },
      // Articles linked from CMS content that haven't been written yet.
      // Temporary (307) so search engines don't treat them as moved for good.
      // These redirects win over real pages: remove the matching line here
      // when an article with that slug is published.
      { source: "/article/nofap-islam", destination: "/category/porn-addiction", permanent: false },
      { source: "/article/porn-addiction-causes", destination: "/category/porn-addiction", permanent: false },
      { source: "/article/relapse-recovery", destination: "/category/porn-addiction", permanent: false },
      // /blog?page=1 → /blog is handled inside app/blog/page.tsx: a rule here
      // looped onto itself because Next keeps the query string on redirects.
    ];
  },
};

module.exports = nextConfig;
