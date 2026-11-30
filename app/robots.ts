import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo/site";

const SITE_URL = getSiteUrl();

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin/", "/monitoring"],
      },
      {
        userAgent: [
          "OAI-SearchBot",
          "GPTBot",
          "ChatGPT-User",
          "Claude-SearchBot",
          "ClaudeBot",
          "Claude-User",
          "PerplexityBot",
          "Perplexity-User",
          "CCBot",
          "Google-Extended",
        ],
        allow: ["/", "/llms.txt", "/llms-full.txt", "/sitemap.xml"],
        disallow: ["/api/", "/admin/", "/monitoring"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
