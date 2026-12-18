import { DEFAULT_OG_IMAGE } from "../site";
import { SCHEMA_IDS, type SchemaNode } from "./core";

const HEADLINE_MAX = 110;

export interface ArticleNodeInput {
  url: string;
  headline: string;
  description?: string | null;
  datePublished?: string | null;
  dateModified?: string | null;
  section?: string;
  image?: { url: string; width?: number | null; height?: number | null } | null;
  /** @id of the entity the article explains (e.g. a DefinedTerm). */
  aboutId?: string;
  /** @id of an FAQPage on the same URL. */
  faqPageId?: string;
}

/**
 * Generic Article node for long-form explainer pages that are not blog posts
 * (divine names, reference hubs). Author and publisher reference the site
 * Organization by @id, matching BlogPosting. Always carries an image, falling
 * back to the site default, since Article rich results require one.
 */
export function buildArticleNode(input: ArticleNodeInput): SchemaNode {
  const headline =
    input.headline.length <= HEADLINE_MAX
      ? input.headline
      : `${input.headline.slice(0, HEADLINE_MAX - 1)}…`;
  const image = input.image?.url ? input.image : DEFAULT_OG_IMAGE;
  const img: SchemaNode = { "@type": "ImageObject", url: image.url };
  if (image.width) img.width = image.width;
  if (image.height) img.height = image.height;

  const node: SchemaNode = {
    "@type": "Article",
    "@id": `${input.url}#article`,
    headline,
    url: input.url,
    mainEntityOfPage: { "@type": "WebPage", "@id": input.url },
    author: { "@id": SCHEMA_IDS.organization },
    publisher: { "@id": SCHEMA_IDS.organization },
    inLanguage: "ar",
    image: [img],
  };
  if (input.description) node.description = input.description;
  if (input.datePublished) node.datePublished = input.datePublished;
  if (input.dateModified) node.dateModified = input.dateModified;
  if (input.section) node.articleSection = input.section;
  if (input.aboutId) node.about = { "@id": input.aboutId };
  if (input.faqPageId) node.mainEntity = { "@id": input.faqPageId };
  return node;
}
