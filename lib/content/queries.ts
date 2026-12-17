import "server-only";
/**
 * Domain queries for the reading experience. Each function makes a bounded
 * number of requests (noted inline), validates the response and applies the
 * publication policy before anything reaches a page, API route or sitemap.
 */
import { cache } from "react";
import { cmsGet, cmsGetOptional } from "./client";
import { fields, linkPopulate, MEDIA_FILE, REVIEW_STATUS, SOURCE_FIELDS, SOURCE_POPULATE } from "./populate";
import {
  dataList, dataOne, pagination, parseAudio, parseJourney, parseNameDetail, parseNameIndexEntry,
  parsePassage, parseReadingHome, parseSource, parseSurahMeta, parseVideo, isObj, arr, str,
} from "./parse";
import { approvedFilter, isPublicItem, linkTargetVisible, nameListed, namesScope, PUBLIC, visibleLinks, visibleSources, type PolicyMode } from "./policy";
import { normalizeArabic } from "../arabic/normalize";
import type {
  AudioRecording, DivineNameDetail, Journey, NameIndexEntry, Passage, ReadingHome, SourceRef, SurahMetaEntry, Video,
} from "./types";

export const TAGS = {
  names: "divine-names",
  passages: "quran-passages",
  sources: "reference-sources",
  videos: "videos",
  audio: "audio-recordings",
  journeys: "journeys",
  home: "reading-home",
  surahs: "quran-surahs",
  articles: "articles",
} as const;

const PAGE_MAX = 50;
const clampPage = (n: number | undefined) => Math.max(1, Math.min(Number.isFinite(n) ? Number(n) : 1, 1000));
const clampSize = (n: number | undefined, d = 20) => Math.max(1, Math.min(n ?? d, PAGE_MAX));

export interface Page<T> {
  items: T[];
  page: number;
  pageCount: number;
  total: number;
}

// ─── Names (legacy entity, preserved URLs) ─────────────────────────────

/** 1 request, ≤100 rows (the Name number constraint is 1–99). */
export const listNames = cache(async (mode: PolicyMode = PUBLIC): Promise<NameIndexEntry[]> => {
  const json = await cmsGet({
    path: "/divine-names",
    params: {
      ...fields("", ["documentId", "slug", "number", "arabic", "transliteration", "updatedAt"]),
      ...REVIEW_STATUS(),
      "sort[0]": "number:asc",
      "pagination[pageSize]": "100",
    },
    tags: [TAGS.names],
    revalidate: 3600,
    preview: mode.preview,
  });
  const scope = namesScope();
  return dataList(json)
    .map(parseNameIndexEntry)
    .filter((n): n is NameIndexEntry => n !== null && nameListed(n, scope, mode));
});

/** 1 request. Links are populated one level deep with explicit fields. */
export const getName = cache(async (slugValue: string, mode: PolicyMode = PUBLIC): Promise<DivineNameDetail | null> => {
  const json = await cmsGet({
    path: "/divine-names",
    params: {
      "filters[slug][$eq]": slugValue,
      "pagination[pageSize]": "1",
      "populate[faqs]": "true",
      "populate[sources]": "true",
      "populate[seo][populate][og_image][fields][0]": "url",
      ...MEDIA_FILE("populate[audio]"),
      ...REVIEW_STATUS(),
      "populate[sections]": "true",
      ...linkPopulate("populate[marginLinks]"),
      ...linkPopulate("populate[nextStep]"),
    },
    tags: [TAGS.names, `${TAGS.names}:${slugValue}`],
    revalidate: 600,
    preview: mode.preview,
  });
  const name = parseNameDetail(dataOne(json));
  if (!name) return null;
  return {
    ...name,
    marginLinks: visibleLinks(name, name.marginLinks, mode),
    nextStep: name.nextStep && visibleLinks(name, [name.nextStep], mode)[0] ? name.nextStep : null,
  };
});

// ─── Qur'anic passages ──────────────────────────────────────────────────

const PASSAGE_LIST_FIELDS = ["documentId", "slug", "surah", "ayahStart", "ayahEnd", "heading", "updatedAt", "publishedAt"];

/** 1 request, bounded page. */
export async function listPassages(
  opts: { page?: number; pageSize?: number; surah?: number } = {},
  mode: PolicyMode = PUBLIC,
): Promise<Page<Passage>> {
  const params: Record<string, string> = {
    ...fields("", PASSAGE_LIST_FIELDS),
    ...REVIEW_STATUS(),
    "sort[0]": "surah:asc",
    "sort[1]": "ayahStart:asc",
    "pagination[page]": String(clampPage(opts.page)),
    "pagination[pageSize]": String(clampSize(opts.pageSize)),
  };
  if (opts.surah) params["filters[surah][$eq]"] = String(opts.surah);
  Object.assign(params, approvedFilter(mode));
  const json = await cmsGet({ path: "/quran-passages", params, tags: [TAGS.passages], preview: mode.preview });
  const items = dataList(json).map(parsePassage).filter((p): p is Passage => p !== null && isPublicItem(p, mode));
  return { items, ...pagination(json) };
}

/** 1 request. */
export const getPassage = cache(async (slugValue: string, mode: PolicyMode = PUBLIC): Promise<Passage | null> => {
  const json = await cmsGet({
    path: "/quran-passages",
    params: {
      "filters[slug][$eq]": slugValue,
      "pagination[pageSize]": "1",
      ...REVIEW_STATUS(),
      ...SOURCE_POPULATE("populate[textEdition]"),
      ...SOURCE_POPULATE("populate[sources]"),
      ...linkPopulate("populate[links]"),
    },
    tags: [TAGS.passages, `${TAGS.passages}:${slugValue}`],
    preview: mode.preview,
  });
  const p = parsePassage(dataOne(json));
  if (!p || !isPublicItem(p, mode)) return null;
  // Verbatim text is shown only with an approved text edition.
  const editionOk = p.textEdition !== null && (mode.preview || p.textEdition.approved);
  return {
    ...p,
    textEdition: editionOk ? p.textEdition : null,
    arabicText: editionOk ? p.arabicText : null,
    sources: visibleSources(p.sources, mode),
    links: visibleLinks(p, p.links, mode),
  };
});

export interface Backlink {
  nameSlug: string;
  nameArabic: string;
  sectionId: string | null;
  label: string | null;
}

/** 1 request: approved Names whose margin references this passage (≤20). */
export async function getPassageBacklinks(documentId: string, mode: PolicyMode = PUBLIC): Promise<Backlink[]> {
  const json = await cmsGetOptional({
    path: "/divine-names",
    params: {
      "filters[marginLinks][passage][documentId][$eq]": documentId,
      ...fields("", ["documentId", "slug", "arabic", "number"]),
      ...REVIEW_STATUS(),
      "populate[marginLinks][fields][0]": "sectionId",
      "populate[marginLinks][fields][1]": "label",
      "populate[marginLinks][populate][passage][fields][0]": "documentId",
      "pagination[pageSize]": "20",
    },
    tags: [TAGS.names, TAGS.passages],
    preview: mode.preview,
  });
  const out: Backlink[] = [];
  for (const raw of dataList(json)) {
    const n = parseNameIndexEntry(raw);
    if (!n || !isObj(raw) || !isPublicItem(n, mode)) continue;
    for (const l of arr(raw.marginLinks)) {
      if (!isObj(l) || !isObj(l.passage) || l.passage.documentId !== documentId) continue;
      out.push({ nameSlug: n.slug, nameArabic: n.arabic, sectionId: str(l.sectionId, 48), label: str(l.label, 160) });
    }
  }
  return out;
}

/** 1 request, owner-supplied surah names/ayah counts (optional data). */
export const listSurahMeta = cache(async (): Promise<Map<number, SurahMetaEntry>> => {
  const json = await cmsGetOptional({
    path: "/quran-surahs",
    params: { ...fields("", ["number", "name", "ayahCount"]), "pagination[pageSize]": "114", "sort[0]": "number:asc" },
    tags: [TAGS.surahs],
    revalidate: 86400,
  });
  const map = new Map<number, SurahMetaEntry>();
  for (const s of dataList(json).map(parseSurahMeta)) if (s) map.set(s.number, s);
  return map;
});

// ─── Sources ────────────────────────────────────────────────────────────

/** 1 request, ≤200 owner-supplied sources (bounded). */
export async function listSources(mode: PolicyMode = PUBLIC): Promise<SourceRef[]> {
  const json = await cmsGet({
    path: "/reference-sources",
    params: { ...fields("", SOURCE_FIELDS), ...REVIEW_STATUS(), ...approvedFilter(mode), "sort[0]": "title:asc", "pagination[pageSize]": "200" },
    tags: [TAGS.sources],
    preview: mode.preview,
  });
  return dataList(json)
    .filter((raw) => mode.preview || (isObj(raw) && isObj(raw.review) && raw.review.status === "approved"))
    .map(parseSource)
    .filter((s): s is SourceRef => s !== null);
}

// ─── Media ──────────────────────────────────────────────────────────────

const MEDIA_LIST = ["documentId", "slug", "title", "durationSeconds", "summary", "updatedAt", "publishedAt"];

export async function listVideos(opts: { page?: number; pageSize?: number } = {}, mode: PolicyMode = PUBLIC): Promise<Page<Video>> {
  const json = await cmsGet({
    path: "/videos",
    params: {
      ...fields("", [...MEDIA_LIST, "youtubeId", "originalDate"]),
      ...REVIEW_STATUS(),
      ...approvedFilter(mode),
      ...MEDIA_FILE("populate[poster]"),
      ...fields("populate[series]", ["slug", "title"]),
      "sort[0]": "originalDate:desc",
      "sort[1]": "publishedAt:desc",
      "pagination[page]": String(clampPage(opts.page)),
      "pagination[pageSize]": String(clampSize(opts.pageSize, 24)),
    },
    tags: [TAGS.videos],
    preview: mode.preview,
  });
  const items = dataList(json).map(parseVideo).filter((v): v is Video => v !== null && isPublicItem(v, mode));
  return { items, ...pagination(json) };
}

export const getVideo = cache(async (slugValue: string, mode: PolicyMode = PUBLIC): Promise<Video | null> => {
  const json = await cmsGet({
    path: "/videos",
    params: {
      "filters[slug][$eq]": slugValue,
      "pagination[pageSize]": "1",
      ...REVIEW_STATUS(),
      ...MEDIA_FILE("populate[poster]"),
      ...MEDIA_FILE("populate[captions]"),
      "populate[chapters]": "true",
      ...fields("populate[series]", ["slug", "title"]),
      ...SOURCE_POPULATE("populate[sources]"),
      ...linkPopulate("populate[links]"),
    },
    tags: [TAGS.videos, `${TAGS.videos}:${slugValue}`],
    preview: mode.preview,
  });
  const v = parseVideo(dataOne(json));
  if (!v || !isPublicItem(v, mode)) return null;
  return { ...v, sources: visibleSources(v.sources, mode), links: visibleLinks(v, v.links, mode) };
});

export async function listAudio(opts: { page?: number; pageSize?: number } = {}, mode: PolicyMode = PUBLIC): Promise<Page<AudioRecording>> {
  const json = await cmsGet({
    path: "/audio-recordings",
    params: {
      ...fields("", [...MEDIA_LIST, "recordedAt"]),
      ...REVIEW_STATUS(),
      ...approvedFilter(mode),
      ...fields("populate[series]", ["slug", "title"]),
      "sort[0]": "recordedAt:desc",
      "sort[1]": "publishedAt:desc",
      "pagination[page]": String(clampPage(opts.page)),
      "pagination[pageSize]": String(clampSize(opts.pageSize, 24)),
    },
    tags: [TAGS.audio],
    preview: mode.preview,
  });
  const items = dataList(json).map(parseAudio).filter((a): a is AudioRecording => a !== null && isPublicItem(a, mode));
  return { items, ...pagination(json) };
}

export const getAudio = cache(async (slugValue: string, mode: PolicyMode = PUBLIC): Promise<AudioRecording | null> => {
  const json = await cmsGet({
    path: "/audio-recordings",
    params: {
      "filters[slug][$eq]": slugValue,
      "pagination[pageSize]": "1",
      ...REVIEW_STATUS(),
      ...MEDIA_FILE("populate[file]"),
      "populate[chapters]": "true",
      ...fields("populate[series]", ["slug", "title"]),
      ...SOURCE_POPULATE("populate[sources]"),
      ...linkPopulate("populate[links]"),
    },
    tags: [TAGS.audio, `${TAGS.audio}:${slugValue}`],
    preview: mode.preview,
  });
  const a = parseAudio(dataOne(json));
  if (!a || !isPublicItem(a, mode)) return null;
  return { ...a, sources: visibleSources(a.sources, mode), links: visibleLinks(a, a.links, mode) };
});

// ─── Journeys ───────────────────────────────────────────────────────────

export async function listJourneys(mode: PolicyMode = PUBLIC): Promise<Journey[]> {
  const json = await cmsGet({
    path: "/journeys",
    params: {
      ...fields("", ["documentId", "slug", "title", "intro", "updatedAt", "publishedAt"]),
      ...REVIEW_STATUS(),
      ...approvedFilter(mode),
      "sort[0]": "publishedAt:desc",
      "pagination[pageSize]": "50",
    },
    tags: [TAGS.journeys],
    preview: mode.preview,
  });
  return dataList(json).map(parseJourney).filter((j): j is Journey => j !== null && isPublicItem(j, mode));
}

export const getJourney = cache(async (slugValue: string, mode: PolicyMode = PUBLIC): Promise<Journey | null> => {
  const json = await cmsGet({
    path: "/journeys",
    params: {
      "filters[slug][$eq]": slugValue,
      "pagination[pageSize]": "1",
      ...REVIEW_STATUS(),
      "populate[steps][fields][0]": "title",
      "populate[steps][fields][1]": "note",
      "populate[steps][fields][2]": "targetAnchor",
      "populate[steps][fields][3]": "startSeconds",
      ...linkPopulate("populate[steps]"),
    },
    tags: [TAGS.journeys, `${TAGS.journeys}:${slugValue}`],
    preview: mode.preview,
  });
  const j = parseJourney(dataOne(json));
  if (!j || !isPublicItem(j, mode)) return null;
  // A step whose target is not public is skipped, never shown as a dead link.
  const steps = j.steps.filter((s) => linkTargetVisible(s, mode));
  return { ...j, steps };
});

// ─── Home ───────────────────────────────────────────────────────────────

/** 1 request (single type). Missing single type → null, not an error page. */
export const getReadingHome = cache(async (mode: PolicyMode = PUBLIC): Promise<ReadingHome | null> => {
  const json = await cmsGet({
    path: "/reading-home",
    params: {
      ...REVIEW_STATUS(),
      ...linkPopulate("populate[startingPoint]"),
      ...linkPopulate("populate[sequence]"),
      ...fields("populate[journey]", ["documentId", "slug", "title"]),
      "populate[journey][populate][review][fields][0]": "status",
      "populate[seo][populate][og_image][fields][0]": "url",
    },
    tags: [TAGS.home],
    preview: mode.preview,
  });
  const raw = dataOne(json);
  const home = parseReadingHome(raw);
  if (!home) return null;
  const approved = mode.preview || (isObj(raw) && isObj(raw.review) && raw.review.status === "approved");
  if (!approved) return null;
  const origin = { approved: true };
  const start = home.startingPoint ? visibleLinks(origin, [home.startingPoint], mode)[0] ?? null : null;
  const journey = home.journey && (mode.preview || home.journey.approved) ? home.journey : null;
  return { ...home, journey, startingPoint: start, sequence: visibleLinks(origin, home.sequence, mode) };
});

// ─── Counts for navigation (decides which sections exist) ──────────────

export interface SectionPresence {
  names: boolean;
  quran: boolean;
  videos: boolean;
  audio: boolean;
  journeys: boolean;
  sources: boolean;
}

/** 6 tiny requests (pageSize=1, one field), cached 5 minutes. */
/**
 * Which sections exist. Pages use the lenient form (an outage hides a section);
 * the sitemap and llms.txt use the strict form, so an outage fails the
 * regeneration and the last valid copy keeps being served.
 */
async function sectionPresence(strict: boolean): Promise<SectionPresence> {
  const probe = async (path: string, tag: string, approvedOnly: boolean) => {
    const json = await (strict ? cmsGet : cmsGetOptional)({
      path,
      params: {
        "fields[0]": "documentId",
        "pagination[pageSize]": "1",
        ...(approvedOnly ? { "filters[review][status][$eq]": "approved" } : {}),
      },
      tags: [tag],
    });
    return json ? pagination(json).total > 0 : false;
  };
  const [names, quran, videos, audio, journeys, sources] = await Promise.all([
    probe("/divine-names", TAGS.names, namesScope() === "approved-only"),
    process.env.QURAN_HUB === "on" ? probe("/quran-passages", TAGS.passages, true) : Promise.resolve(false),
    probe("/videos", TAGS.videos, true),
    probe("/audio-recordings", TAGS.audio, true),
    probe("/journeys", TAGS.journeys, true),
    probe("/reference-sources", TAGS.sources, true),
  ]);
  return { names, quran, videos, audio, journeys, sources };
}
export const getSectionPresence = cache(() => sectionPresence(false));
export const getSectionPresenceStrict = cache(() => sectionPresence(true));

// ─── Search ─────────────────────────────────────────────────────────────

export type SearchKind = "name" | "passage" | "article" | "video" | "audio";
export interface SearchHit {
  kind: SearchKind;
  title: string;
  href: string;
  meta: string | null;
  rank: number;
}

/**
 * Bounded search: names are matched in memory against the cached index
 * (≤100 rows, 0 extra requests); other types use one `$containsi` query on
 * the stored normalised `searchText` (≤10 rows each). Max 4 requests.
 */
export async function searchContent(query: string, kinds: SearchKind[], mode: PolicyMode = PUBLIC) {
  const q = query.trim().slice(0, 80);
  const nq = normalizeArabic(q);
  if (!nq) return { hits: [] as SearchHit[], failed: [] as SearchKind[] };

  const failed: SearchKind[] = [];
  const typed = async (
    kind: SearchKind, path: string, tag: string, fieldList: string[], map: (raw: unknown) => SearchHit | null,
  ): Promise<SearchHit[]> => {
    if (!kinds.includes(kind)) return [];
    const json = await cmsGetOptional({
      path,
      params: {
        "filters[searchText][$containsi]": nq,
        "filters[review][status][$eq]": "approved",
        ...fields("", fieldList),
        "pagination[pageSize]": "10",
      },
      tags: [tag],
      revalidate: 120,
      preview: mode.preview,
    });
    if (json === null) { failed.push(kind); return []; }
    return dataList(json).map(map).filter((h): h is SearchHit => h !== null);
  };

  const { matchRank } = await import("../arabic/normalize");
  const [names, passages, articles, videos, audio] = await Promise.all([
    kinds.includes("name")
      ? listNames(mode).then((list) => list.flatMap((n) => {
          const r = Math.max(matchRank(n.arabic, q), n.transliteration ? matchRank(n.transliteration, q) : 0);
          return r ? [{ kind: "name" as const, title: n.arabic, href: `/asma-allah/${n.slug}`, meta: n.transliteration, rank: r }] : [];
        })).catch(() => { failed.push("name"); return []; })
      : Promise.resolve([]),
    // Verbatim text is fetched only to rank: an exact match (marks included) comes first.
    typed("passage", "/quran-passages", TAGS.passages, ["slug", "surah", "ayahStart", "ayahEnd", "heading", "arabicText", "documentId"], (raw) => {
      const p = parsePassage(raw);
      const text = isObj(raw) ? str(raw.arabicText, 20000) ?? "" : "";
      return p ? { kind: "passage", title: p.heading ?? `${p.surah}:${p.ayahStart}`, href: `/quran/${p.slug}`, meta: null, rank: Math.max(matchRank(p.heading ?? "", q), matchRank(text, q)) || 1 } : null;
    }),
    typed("article", "/articles", TAGS.articles, ["slug", "title", "excerpt"], (raw) => {
      if (!isObj(raw)) return null;
      const title = str(raw.title, 300); const s = str(raw.slug, 200);
      return title && s ? { kind: "article", title, href: `/article/${s}`, meta: null, rank: matchRank(title, q) || 1 } : null;
    }),
    typed("video", "/videos", TAGS.videos, ["slug", "title", "documentId", "youtubeId"], (raw) => {
      if (!isObj(raw)) return null;
      const title = str(raw.title, 300); const s = str(raw.slug, 200);
      return title && s ? { kind: "video", title, href: `/videos/${s}`, meta: null, rank: matchRank(title, q) || 1 } : null;
    }),
    typed("audio", "/audio-recordings", TAGS.audio, ["slug", "title", "documentId"], (raw) => {
      if (!isObj(raw)) return null;
      const title = str(raw.title, 300); const s = str(raw.slug, 200);
      return title && s ? { kind: "audio", title, href: `/audio/${s}`, meta: null, rank: matchRank(title, q) || 1 } : null;
    }),
  ]);
  const hits = [...names, ...passages, ...articles, ...videos, ...audio].sort((a, b) => b.rank - a.rank);
  return { hits, failed };
}

/** Exact reference lookup: 1 request by slug. */
export async function findPassageByRef(slugValue: string, mode: PolicyMode = PUBLIC): Promise<Passage | null> {
  return getPassage(slugValue, mode).catch(() => null);
}

/**
 * Curated passages that overlap a reference (e.g. 2:255 → "2-255-257").
 * 1 request, ≤10 rows. Returns null when the CMS is unavailable so the
 * caller can say so instead of claiming there is nothing.
 */
export async function findPassagesOverlapping(
  ref: { surah: number; ayahStart: number; ayahEnd: number }, mode: PolicyMode = PUBLIC,
): Promise<Passage[] | null> {
  const json = await cmsGetOptional({
    path: "/quran-passages",
    params: {
      ...fields("", PASSAGE_LIST_FIELDS),
      ...REVIEW_STATUS(),
      "filters[surah][$eq]": String(ref.surah),
      "filters[ayahStart][$lte]": String(ref.ayahEnd),
      "filters[ayahEnd][$gte]": String(ref.ayahStart),
      "sort[0]": "ayahStart:asc",
      "pagination[pageSize]": "10",
    },
    tags: [TAGS.passages],
    preview: mode.preview,
  });
  if (json === null) return null;
  return dataList(json).map(parsePassage).filter((p): p is Passage => p !== null && isPublicItem(p, mode));
}

export { parseSource };

// ─── Trust / utility pages (existing CMS "page" entries, reused) ───────

export const TRUST_PAGES = [
  { slug: "about", label: "عن الموقع" },
  { slug: "methodology", label: "المنهج التحريري" },
  { slug: "corrections", label: "التصحيحات" },
  { slug: "contact", label: "تواصل" },
  { slug: "privacy", label: "الخصوصية" },
  { slug: "accessibility", label: "إمكانية الوصول" },
] as const;

/** 1 request: which trust pages actually exist, so the footer never links to a 404. */
export const listExistingTrustPages = cache(async (): Promise<{ slug: string; label: string }[]> => {
  const json = await cmsGetOptional({
    path: "/pages",
    params: {
      "fields[0]": "slug",
      ...Object.fromEntries(TRUST_PAGES.map((p, i) => [`filters[slug][$in][${i}]`, p.slug])),
      "pagination[pageSize]": "20",
    },
    tags: ["pages"],
    revalidate: 3600,
  });
  const present = new Set(dataList(json).flatMap((r) => (isObj(r) && typeof r.slug === "string" ? [r.slug] : [])));
  return TRUST_PAGES.filter((p) => present.has(p.slug));
});


// ─── Crawl inventory (sitemap, llms.txt) ───────────────────────────────

export interface SlugEntry { slug: string; updatedAt: string | null }

/**
 * Every public slug of a type. Bounded to 7,000 rows (70 requests of 100, the
 * CMS page limit): enough for a passage per ayah (6,236). Hitting the bound is
 * logged, never silent. Throws on CMS failure: callers must not publish a
 * partial inventory.
 */
const SLUG_PAGE_LIMIT = 70;
export async function listPublicSlugs(
  path: "/quran-passages" | "/videos" | "/audio-recordings" | "/journeys",
  tag: string,
): Promise<SlugEntry[]> {
  const out: SlugEntry[] = [];
  for (let page = 1; page <= SLUG_PAGE_LIMIT; page++) {
    const json = await cmsGet({
      path,
      params: {
        ...fields("", ["slug", "updatedAt"]),
        "filters[review][status][$eq]": "approved",
        "sort[0]": "id:asc",
        "pagination[page]": String(page),
        "pagination[pageSize]": "100",
      },
      tags: [tag],
      revalidate: 3600,
    });
    for (const raw of dataList(json)) {
      if (!isObj(raw)) continue;
      const s = str(raw.slug, 200);
      if (s) out.push({ slug: s, updatedAt: str(raw.updatedAt, 40) });
    }
    const { pageCount } = pagination(json);
    if (page >= pageCount) break;
    if (page === SLUG_PAGE_LIMIT) console.warn(`[inventory] ${path}: ${pageCount} pages, listing stopped at ${SLUG_PAGE_LIMIT * 100} rows`);
  }
  return out;
}
