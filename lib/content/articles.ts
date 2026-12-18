import "server-only";
/** Article projections for the reading experience (legacy entity, preserved URLs). */
import { cache } from "react";
import { cmsGet } from "./client";
import { dataList, dataOne, isApprovedRaw, isObj, str } from "./parse";
import { REVIEW_STATUS } from "./populate";
import type { PolicyMode } from "./policy";
import { PUBLIC } from "./policy";

export interface ArticleProjection {
  documentId: string;
  slug: string;
  title: string;
  excerpt: string | null;
  approved: boolean;
  updatedAt: string | null;
  publishedDate: string | null;
}

function parse(raw: unknown): ArticleProjection | null {
  if (!isObj(raw)) return null;
  const slug = str(raw.slug, 200); const title = str(raw.title, 300); const documentId = str(raw.documentId, 64);
  if (!slug || !title || !documentId) return null;
  return {
    documentId, slug, title, excerpt: str(raw.excerpt, 600), approved: isApprovedRaw(raw),
    updatedAt: str(raw.updatedAt, 40), publishedDate: str(raw.published_date, 40),
  };
}

export const getArticleProjection = cache(async (slug: string, mode: PolicyMode = PUBLIC) => {
  const json = await cmsGet({
    path: "/articles",
    params: { "filters[slug][$eq]": slug, "fields[0]": "slug", "fields[1]": "title", "fields[2]": "excerpt", "fields[3]": "documentId", "fields[4]": "updatedAt", "fields[5]": "published_date", ...REVIEW_STATUS(), "pagination[pageSize]": "1" },
    tags: ["articles"],
    preview: mode.preview,
  });
  return parse(dataOne(json));
});

/** Curated reading index: approved articles only (bounded, paginated). */
export async function listApprovedArticles(page = 1, mode: PolicyMode = PUBLIC) {
  const json = await cmsGet({
    path: "/articles",
    params: {
      "filters[review][status][$eq]": "approved",
      "fields[0]": "slug", "fields[1]": "title", "fields[2]": "excerpt", "fields[3]": "documentId", "fields[4]": "updatedAt", "fields[5]": "published_date",
      ...REVIEW_STATUS(), "sort[0]": "published_date:desc",
      "pagination[page]": String(Math.max(1, Math.min(page, 500))), "pagination[pageSize]": "20",
    },
    tags: ["articles"],
    preview: mode.preview,
  });
  return dataList(json).map(parse).filter((a): a is ArticleProjection => a !== null && (mode.preview || a.approved));
}
