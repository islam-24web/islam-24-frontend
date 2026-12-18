import type { MetadataRoute } from "next";
import { getAllSlugs, type SitemapSlugs } from "@/lib/api";
import { getAllDivineNames } from "@/lib/divine-names/api";
import { getSiteUrl } from "@/lib/seo/site";

const SITE_URL = getSiteUrl();
const RESERVED_ARTICLE_SLUGS = new Set(["article", "preview", "test", "undefined", "null"]);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let slugs: SitemapSlugs = {
    pages: [], articles: [], categories: [], pageDates: {}, articleDates: {}, categoryDates: {},
  };
  let divineNames: Awaited<ReturnType<typeof getAllDivineNames>> = [];

  try {
    [slugs, divineNames] = await Promise.all([getAllSlugs(), getAllDivineNames()]);
  } catch (error) {
    console.error("Failed to fetch slugs for sitemap:", error);
  }

  // lastmod must reflect real content changes: Google ignores it site-wide
  // once it sees every URL claiming "modified today". Hubs take the date of
  // their newest entry.
  const latestArticle = latest(Object.values(slugs.articleDates));
  const latestDivineName = latest(divineNames.map((d) => d.updatedAt));

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: latest([latestArticle, latestDivineName]),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${SITE_URL}/blog`,
      lastModified: latestArticle,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/asma-allah`,
      lastModified: latestDivineName,
      changeFrequency: "weekly",
      priority: 0.9,
    },
  ];

  const pageRoutes: MetadataRoute.Sitemap = slugs.pages
    .filter((slug) => slug !== "home")
    .map((slug) => ({
      url: `${SITE_URL}/${slug}`,
      lastModified: slugs.pageDates[slug],
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));

  const articleRoutes: MetadataRoute.Sitemap = slugs.articles
    // Asma Allah slugs (`name-NN-X`) are 301-redirected to /asma-allah/*,
    // so exclude them from /article/* sitemap entries even if the source
    // article rows are still published mid-migration.
    .filter((slug) => !/^name-\d+-/.test(slug))
    .filter((slug) => !RESERVED_ARTICLE_SLUGS.has(slug))
    .map((slug) => ({
      url: `${SITE_URL}/article/${slug}`,
      lastModified: slugs.articleDates[slug],
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));

  const divineNameRoutes: MetadataRoute.Sitemap = divineNames.map(({ slug, updatedAt }) => ({
    url: `${SITE_URL}/asma-allah/${slug}`,
    lastModified: updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const categoryRoutes: MetadataRoute.Sitemap = slugs.categories.map((slug) => ({
    url: `${SITE_URL}/category/${slug}`,
    lastModified: slugs.categoryDates[slug],
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  const appRoutes: MetadataRoute.Sitemap = ["sibaq", "saghir-scientist", "sabab"].map((slug) => ({
    url: `${SITE_URL}/apps/${slug}`,
    lastModified: latestArticle,
    changeFrequency: "monthly" as const,
    priority: 0.5,
  }));

  return [
    ...staticRoutes,
    ...appRoutes,
    ...pageRoutes,
    ...articleRoutes,
    ...divineNameRoutes,
    ...categoryRoutes,
  ];
}

/** Newest ISO date in the list, or undefined (lastmod is then omitted). */
function latest(dates: (string | null | undefined)[]): string | undefined {
  return dates.reduce<string | undefined>((max, d) => (d && (!max || d > max) ? d : max), undefined);
}
