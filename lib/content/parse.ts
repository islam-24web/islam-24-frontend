/**
 * Runtime validation of CMS responses. Anything malformed is dropped (and
 * logged once) instead of crashing a page or rendering a partial record.
 * Pure functions: no I/O, no env — unit-tested in tests/unit/parse.test.ts.
 */
import { isBlocks, type Blocks } from "./blocks";
import { safeAnchor, safeHref } from "../safe/url";
import { isYouTubeId } from "../media/youtube";
import { validateQuranRef } from "../quran/reference";
import type {
  AudioRecording, Chapter, DivineNameDetail, EditorialLink, FaqItem, Journey, JourneyStep,
  LegacySource, LinkTarget, MediaFile, MediaRef, NameIndexEntry, Passage, PassageRef,
  ReadingHome, RelationType, Section, SeoFields, SourceRef, SurahMetaEntry, Video,
} from "./types";

type Raw = Record<string, unknown>;

export const isObj = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);
export const str = (v: unknown, max = 20000): string | null =>
  typeof v === "string" && v.trim() !== "" && v.length <= max ? v : null;
export const int = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): number | null =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max ? v : null;
export const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const date = (v: unknown): string | null => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? v : null);
const slug = (v: unknown): string | null => (typeof v === "string" && /^[a-z0-9][a-z0-9-]{0,120}$/i.test(v) ? v : null);
const blocks = (v: unknown): Blocks => (isBlocks(v) ? v : []);

/** Response envelope helpers. */
export function dataList(json: unknown): unknown[] {
  return isObj(json) ? arr(json.data) : [];
}
export function dataOne(json: unknown): unknown {
  if (!isObj(json)) return null;
  return Array.isArray(json.data) ? (json.data[0] ?? null) : (json.data ?? null);
}
export function pagination(json: unknown): { page: number; pageCount: number; total: number } {
  const p = isObj(json) && isObj(json.meta) && isObj(json.meta.pagination) ? json.meta.pagination : {};
  return { page: int(p.page, 1) ?? 1, pageCount: int(p.pageCount) ?? 0, total: int(p.total) ?? 0 };
}

export function isApprovedRaw(raw: unknown): boolean {
  return isObj(raw) && isObj(raw.review) && raw.review.status === "approved";
}

export function parseMedia(v: unknown): MediaFile | null {
  if (!isObj(v)) return null;
  const url = safeHref(v.url);
  if (!url) return null;
  return {
    url,
    mime: str(v.mime, 100),
    size: typeof v.size === "number" && v.size >= 0 ? v.size : null,
    width: int(v.width),
    height: int(v.height),
    alternativeText: str(v.alternativeText, 300),
  };
}

export function parseSource(v: unknown): SourceRef | null {
  if (!isObj(v)) return null;
  const s = slug(v.slug);
  const title = str(v.title, 300);
  const documentId = str(v.documentId, 64);
  if (!s || !title || !documentId) return null;
  return {
    documentId, slug: s, title,
    author: str(v.author, 200), edition: str(v.edition, 200), publisher: str(v.publisher, 200),
    year: str(v.year, 20), url: safeHref(v.url), kind: str(v.kind, 40),
    approved: isApprovedRaw(v),
  };
}

export function parseChapters(v: unknown, durationSeconds?: number | null): Chapter[] {
  const out: Chapter[] = [];
  for (const c of arr(v)) {
    if (!isObj(c)) continue;
    const title = str(c.title, 200);
    const start = int(c.startSeconds, 0, 24 * 3600);
    if (!title || start === null) continue;
    if (durationSeconds && start >= durationSeconds) continue;
    out.push({ title, startSeconds: start, anchor: safeAnchor(c.anchor) });
  }
  return out.sort((a, b) => a.startSeconds - b.startSeconds);
}

function parsePassageRef(v: unknown): PassageRef | null {
  if (!isObj(v)) return null;
  const s = slug(v.slug);
  const documentId = str(v.documentId, 64);
  const surah = int(v.surah, 1, 114);
  const ayahStart = int(v.ayahStart, 1, 999);
  const ayahEnd = int(v.ayahEnd ?? v.ayahStart, 1, 999);
  if (!s || !documentId || surah === null || ayahStart === null || ayahEnd === null) return null;
  if (!validateQuranRef({ surah, ayahStart, ayahEnd }).ok) return null;
  return { documentId, slug: s, surah, ayahStart, ayahEnd, heading: str(v.heading, 200), approved: isApprovedRaw(v) };
}

function parseMediaRef(v: unknown): MediaRef | null {
  if (!isObj(v)) return null;
  const s = slug(v.slug);
  const documentId = str(v.documentId, 64);
  const title = str(v.title, 300);
  if (!s || !documentId || !title) return null;
  const durationSeconds = int(v.durationSeconds, 1, 24 * 3600);
  return { documentId, slug: s, title, durationSeconds, chapters: parseChapters(v.chapters, durationSeconds), approved: isApprovedRaw(v) };
}

const RELATIONS: RelationType[] = ["direct_occurrence", "editorial_association", "explains", "recording", "source", "next_step"];

/** Exactly one target per link; links with zero or several targets are rejected. */
export function parseTarget(v: Raw): LinkTarget | null {
  const found: LinkTarget[] = [];
  if (isObj(v.name)) {
    const n = v.name;
    const s = slug(n.slug); const arabic = str(n.arabic, 80); const documentId = str(n.documentId, 64);
    if (s && arabic && documentId) found.push({ kind: "name", ref: { documentId, slug: s, arabic, number: int(n.number, 1, 99), approved: isApprovedRaw(n) } });
  }
  if (isObj(v.passage)) { const ref = parsePassageRef(v.passage); if (ref) found.push({ kind: "passage", ref }); }
  if (isObj(v.article)) {
    const a = v.article;
    const s = slug(a.slug); const title = str(a.title, 300); const documentId = str(a.documentId, 64);
    if (s && title && documentId) found.push({ kind: "article", ref: { documentId, slug: s, title, approved: isApprovedRaw(a) } });
  }
  if (isObj(v.video)) { const ref = parseMediaRef(v.video); if (ref) found.push({ kind: "video", ref }); }
  if (isObj(v.audio)) { const ref = parseMediaRef(v.audio); if (ref) found.push({ kind: "audio", ref }); }
  if (isObj(v.source)) { const ref = parseSource(v.source); if (ref) found.push({ kind: "source", ref }); }
  if (isObj(v.journey)) {
    const j = v.journey; const s = slug(j.slug); const title = str(j.title, 300); const documentId = str(j.documentId, 64);
    if (s && title && documentId) found.push({ kind: "journey", ref: { documentId, slug: s, title, approved: isApprovedRaw(j) } });
  }
  return found.length === 1 ? found[0] : null;
}

export function parseLink(v: unknown): EditorialLink | null {
  if (!isObj(v)) return null;
  const target = parseTarget(v);
  if (!target) return null;
  const relationType = RELATIONS.includes(v.relationType as RelationType) ? (v.relationType as RelationType) : null;
  if (!relationType) return null;
  let startSeconds = int(v.startSeconds, 0, 24 * 3600);
  if (startSeconds !== null && (target.kind === "audio" || target.kind === "video")) {
    const d = target.ref.durationSeconds;
    if (d && startSeconds >= d) startSeconds = null;
  } else if (target.kind !== "audio" && target.kind !== "video") {
    startSeconds = null;
  }
  return {
    relationType,
    label: str(v.label, 160),
    sectionId: safeAnchor(v.sectionId),
    targetAnchor: safeAnchor(v.targetAnchor),
    startSeconds,
    target,
  };
}

export const parseLinks = (v: unknown): EditorialLink[] =>
  arr(v).map(parseLink).filter((l): l is EditorialLink => l !== null);

export function parseSections(v: unknown): Section[] {
  const seen = new Set<string>();
  const out: Section[] = [];
  for (const s of arr(v)) {
    if (!isObj(s)) continue;
    const anchor = safeAnchor(s.anchor);
    if (!anchor || seen.has(anchor)) continue;
    seen.add(anchor);
    out.push({ anchor, heading: str(s.heading, 200), body: blocks(s.body) });
  }
  return out;
}

export function parseSeo(v: unknown): SeoFields | null {
  if (!isObj(v)) return null;
  return {
    title: str(v.meta_title, 120),
    description: str(v.meta_description, 300),
    noIndex: v.no_index === true,
    image: parseMedia(v.og_image),
  };
}

export function parseNameIndexEntry(v: unknown): NameIndexEntry | null {
  if (!isObj(v)) return null;
  const s = slug(v.slug); const arabic = str(v.arabic, 80); const documentId = str(v.documentId, 64);
  if (!s || !arabic || !documentId) return null;
  return {
    documentId, slug: s, arabic, number: int(v.number, 1, 99), transliteration: str(v.transliteration, 80),
    approved: isApprovedRaw(v), updatedAt: date(v.updatedAt),
  };
}

export function parseNameDetail(v: unknown): DivineNameDetail | null {
  const base = parseNameIndexEntry(v);
  if (!base || !isObj(v)) return null;
  const faqs: FaqItem[] = arr(v.faqs).flatMap((f) => {
    if (!isObj(f)) return [];
    const q = str(f.question, 500); const a = str(f.answer, 5000);
    return q && a ? [{ question: q, answer: a }] : [];
  });
  const legacySources: LegacySource[] = arr(v.sources).flatMap((s) => {
    if (!isObj(s)) return [];
    const label = str(s.label, 300);
    return label ? [{ label, url: safeHref(s.url), kind: str(s.kind, 40), reference: str(s.reference, 300) }] : [];
  });
  const nextStep = parseLink(v.nextStep);
  return {
    ...base,
    quickAnswer: str(v.quickAnswer, 400),
    legacyBody: str(v.body, 500000),
    sections: parseSections(v.sections),
    marginLinks: parseLinks(v.marginLinks),
    nextStep,
    faqs,
    legacySources,
    audio: parseMedia(v.audio),
    lastReviewedAt: date(v.lastReviewedAt),
    seo: parseSeo(v.seo),
    publishedAt: date(v.publishedAt),
  };
}

export function parsePassage(v: unknown): Passage | null {
  const ref = parsePassageRef(v);
  if (!ref || !isObj(v)) return null;
  const textEdition = parseSource(v.textEdition);
  return {
    ...ref,
    // Verbatim text is only shown with its owner-selected edition (provenance).
    arabicText: textEdition ? str(v.arabicText, 20000) : null,
    textEdition,
    editorialNote: blocks(v.editorialNote),
    links: parseLinks(v.links),
    sources: arr(v.sources).map(parseSource).filter((s): s is SourceRef => s !== null),
    approved: isApprovedRaw(v),
    updatedAt: date(v.updatedAt),
    publishedAt: date(v.publishedAt),
  };
}

function parseSeries(v: unknown): { slug: string; title: string } | null {
  if (!isObj(v)) return null;
  const s = slug(v.slug); const title = str(v.title, 200);
  return s && title ? { slug: s, title } : null;
}

export function parseVideo(v: unknown): Video | null {
  if (!isObj(v)) return null;
  const s = slug(v.slug); const title = str(v.title, 300); const documentId = str(v.documentId, 64);
  if (!s || !title || !documentId || !isYouTubeId(v.youtubeId)) return null;
  const durationSeconds = int(v.durationSeconds, 1, 24 * 3600);
  return {
    documentId, slug: s, title, youtubeId: v.youtubeId,
    poster: parseMedia(v.poster), originalDate: date(v.originalDate), durationSeconds,
    summary: str(v.summary, 2000), chapters: parseChapters(v.chapters, durationSeconds),
    transcript: blocks(v.transcript), captions: parseMedia(v.captions), series: parseSeries(v.series),
    links: parseLinks(v.links), sources: arr(v.sources).map(parseSource).filter((x): x is SourceRef => x !== null),
    approved: isApprovedRaw(v), updatedAt: date(v.updatedAt), publishedAt: date(v.publishedAt),
  };
}

const AUDIO_MIME = /^audio\/(mpeg|mp4|x-m4a|aac|ogg|opus|wav|x-wav|webm)$/;

export function parseAudio(v: unknown): AudioRecording | null {
  if (!isObj(v)) return null;
  const s = slug(v.slug); const title = str(v.title, 300); const documentId = str(v.documentId, 64);
  if (!s || !title || !documentId) return null;
  const file = parseMedia(v.file);
  const durationSeconds = int(v.durationSeconds, 1, 24 * 3600);
  return {
    documentId, slug: s, title,
    file: file && file.mime && AUDIO_MIME.test(file.mime) ? file : null,
    durationSeconds, recordedAt: date(v.recordedAt), summary: str(v.summary, 2000),
    chapters: parseChapters(v.chapters, durationSeconds), transcript: blocks(v.transcript),
    series: parseSeries(v.series), links: parseLinks(v.links),
    sources: arr(v.sources).map(parseSource).filter((x): x is SourceRef => x !== null),
    approved: isApprovedRaw(v), updatedAt: date(v.updatedAt), publishedAt: date(v.publishedAt),
  };
}

export function parseJourney(v: unknown): Journey | null {
  if (!isObj(v)) return null;
  const s = slug(v.slug); const title = str(v.title, 300); const documentId = str(v.documentId, 64);
  if (!s || !title || !documentId) return null;
  const steps: JourneyStep[] = arr(v.steps).flatMap((st) => {
    if (!isObj(st)) return [];
    const target = parseTarget(st);
    if (!target) return [];
    return [{ title: str(st.title, 200), note: str(st.note, 600), targetAnchor: safeAnchor(st.targetAnchor), startSeconds: int(st.startSeconds, 0, 24 * 3600), target }];
  });
  return {
    documentId, slug: s, title, intro: str(v.intro, 1200), steps, ending: blocks(v.ending),
    approved: isApprovedRaw(v), updatedAt: date(v.updatedAt), publishedAt: date(v.publishedAt),
  };
}

export function parseReadingHome(v: unknown): ReadingHome | null {
  if (!isObj(v)) return null;
  const j = isObj(v.journey) ? v.journey : null;
  const journey = j && slug(j.slug) && str(j.title) && str(j.documentId)
    ? { documentId: j.documentId as string, slug: j.slug as string, title: j.title as string, approved: isApprovedRaw(j) }
    : null;
  return {
    title: str(v.title, 120),
    intro: str(v.intro, 600),
    startingPoint: parseLink(v.startingPoint),
    journey,
    sequence: parseLinks(v.sequence).slice(0, 8),
    seo: parseSeo(v.seo),
    updatedAt: date(v.updatedAt),
  };
}

export function parseSurahMeta(v: unknown): SurahMetaEntry | null {
  if (!isObj(v)) return null;
  const number = int(v.number, 1, 114); const name = str(v.name, 60);
  return number && name ? { number, name, ayahCount: int(v.ayahCount, 1, 999) } : null;
}
