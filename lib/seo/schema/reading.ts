/** Schema builders for the reading experience; only properties the page shows. */
import { getSiteAuthor, getSiteUrl } from "../site";
import { SCHEMA_IDS, type SchemaNode } from "./core";
import { buildBreadcrumb, type BreadcrumbItem } from "./breadcrumb";

export function webPageNode(input: {
  url: string; name: string; description?: string | null; dateModified?: string | null;
  datePublished?: string | null; aboutId?: string; type?: string; breadcrumb?: boolean;
}): SchemaNode {
  const node: SchemaNode = {
    "@type": input.type ?? "WebPage",
    "@id": `${input.url}#webpage`,
    url: input.url,
    name: input.name,
    inLanguage: "ar",
    isPartOf: { "@id": SCHEMA_IDS.website },
    publisher: { "@id": SCHEMA_IDS.organization },
  };
  if (input.description) node.description = input.description;
  if (input.datePublished) node.datePublished = input.datePublished;
  if (input.dateModified) node.dateModified = input.dateModified;
  if (input.aboutId) node.about = { "@id": input.aboutId };
  if (input.breadcrumb !== false) node.breadcrumb = { "@id": `${input.url}#breadcrumb` };
  return node;
}

export function breadcrumbNode(url: string, items: BreadcrumbItem[]): SchemaNode {
  return { ...buildBreadcrumb(items), "@id": `${url}#breadcrumb` };
}

/** A Name as a lexical term in the site's index — not a person or entity profile. */
export function nameTermNode(url: string, arabic: string, transliteration: string | null, description: string | null): SchemaNode {
  const site = getSiteUrl();
  const node: SchemaNode = {
    "@type": "DefinedTerm",
    "@id": `${url}#term`,
    name: arabic,
    inLanguage: "ar",
    url,
    inDefinedTermSet: { "@type": "DefinedTermSet", "@id": `${site}/asma-allah#set`, name: "أسماء الله الحسنى", url: `${site}/asma-allah` },
  };
  if (transliteration) node.alternateName = transliteration;
  if (description) node.description = description;
  return node;
}

export function articleNode(input: { url: string; headline: string; description?: string | null; datePublished?: string | null; dateModified?: string | null; aboutId?: string }): SchemaNode {
  const author = getSiteAuthor();
  const node: SchemaNode = {
    "@type": "Article",
    "@id": `${input.url}#article`,
    headline: input.headline.slice(0, 110),
    url: input.url,
    mainEntityOfPage: { "@id": `${input.url}#webpage` },
    publisher: { "@id": SCHEMA_IDS.organization },
    inLanguage: "ar",
  };
  if (author) node.author = { "@type": "Person", ...author };
  if (input.description) node.description = input.description;
  if (input.datePublished) node.datePublished = input.datePublished;
  if (input.dateModified) node.dateModified = input.dateModified;
  if (input.aboutId) node.about = { "@id": input.aboutId };
  return node;
}

export function mediaNode(input: {
  kind: "VideoObject" | "AudioObject"; url: string; name: string; description?: string | null;
  uploadDate?: string | null; durationSeconds?: number | null; thumbnailUrl?: string | null;
  embedUrl?: string | null; contentUrl?: string | null; transcript?: string | null;
}): SchemaNode {
  const author = getSiteAuthor();
  const node: SchemaNode = {
    "@type": input.kind,
    "@id": `${input.url}#media`,
    name: input.name,
    url: input.url,
    inLanguage: "ar",
    publisher: { "@id": SCHEMA_IDS.organization },
    mainEntityOfPage: { "@id": `${input.url}#webpage` },
  };
  if (author) node.author = { "@type": "Person", ...author };
  if (input.description) node.description = input.description;
  if (input.uploadDate) node.uploadDate = input.uploadDate;
  if (input.durationSeconds) node.duration = isoDuration(input.durationSeconds);
  if (input.thumbnailUrl) node.thumbnailUrl = input.thumbnailUrl;
  if (input.embedUrl) node.embedUrl = input.embedUrl;
  if (input.contentUrl) node.contentUrl = input.contentUrl;
  if (input.transcript) node.transcript = input.transcript.slice(0, 5000);
  return node;
}

export function isoDuration(total: number): string {
  const h = Math.floor(total / 3600); const m = Math.floor((total % 3600) / 60); const s = Math.floor(total % 60);
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}${s || (!h && !m) ? `${s}S` : ""}`;
}
