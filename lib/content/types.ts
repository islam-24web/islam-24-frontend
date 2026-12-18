/**
 * Frontend projections of the reading-experience content model.
 * Mirrors backend schemas in backend/src/api/* and backend/src/components/editorial/*.
 * Every field here is owner-supplied; nothing is generated or derived as content.
 */
import type { Blocks } from "./blocks";

export type ReviewStatus = "draft" | "in_review" | "approved" | "changes_requested";

/** Only the status crosses the API boundary; hashes and notes are private in Strapi. */
export interface ReviewProjection {
  status: ReviewStatus | null;
}

export type RelationType =
  | "direct_occurrence"
  | "editorial_association"
  | "explains"
  | "recording"
  | "source"
  | "next_step";

export type TargetKind = "name" | "passage" | "article" | "video" | "audio" | "source" | "journey";

export interface MediaFile {
  url: string;
  mime: string | null;
  size: number | null;
  width?: number | null;
  height?: number | null;
  alternativeText?: string | null;
}

export interface SourceRef {
  documentId: string;
  slug: string;
  title: string;
  author: string | null;
  edition: string | null;
  publisher: string | null;
  year: string | null;
  url: string | null;
  kind: string | null;
  approved: boolean;
}

export interface Chapter {
  title: string;
  startSeconds: number;
  anchor: string | null;
}

export interface NameRef {
  documentId: string;
  slug: string;
  arabic: string;
  number: number | null;
  approved: boolean;
}
export interface PassageRef {
  documentId: string;
  slug: string;
  surah: number;
  ayahStart: number;
  ayahEnd: number;
  heading: string | null;
  approved: boolean;
}
export interface ArticleRef {
  documentId: string;
  slug: string;
  title: string;
  approved: boolean;
}
export interface MediaRef {
  documentId: string;
  slug: string;
  title: string;
  durationSeconds: number | null;
  chapters: Chapter[];
  approved: boolean;
}
export interface JourneyRef {
  documentId: string;
  slug: string;
  title: string;
  approved: boolean;
}

export type LinkTarget =
  | { kind: "name"; ref: NameRef }
  | { kind: "passage"; ref: PassageRef }
  | { kind: "article"; ref: ArticleRef }
  | { kind: "video"; ref: MediaRef }
  | { kind: "audio"; ref: MediaRef }
  | { kind: "source"; ref: SourceRef }
  | { kind: "journey"; ref: JourneyRef };

/** An owner-approved, ordered connection. Never inferred. */
export interface EditorialLink {
  relationType: RelationType;
  label: string | null;
  /** Anchor of the section in the ORIGIN text this link belongs to. */
  sectionId: string | null;
  /** Anchor inside the TARGET (heading id or chapter anchor). */
  targetAnchor: string | null;
  /** Media start position, only when the owner supplied it. */
  startSeconds: number | null;
  target: LinkTarget;
}

export interface Section {
  anchor: string;
  heading: string | null;
  body: Blocks;
}

export interface SeoFields {
  title: string | null;
  description: string | null;
  noIndex: boolean;
  image: MediaFile | null;
}

export interface Passage extends PassageRef {
  arabicText: string | null;
  textEdition: SourceRef | null;
  editorialNote: Blocks;
  links: EditorialLink[];
  sources: SourceRef[];
  approved: boolean;
  updatedAt: string | null;
  publishedAt: string | null;
}

export interface Video {
  documentId: string;
  slug: string;
  title: string;
  youtubeId: string;
  poster: MediaFile | null;
  originalDate: string | null;
  durationSeconds: number | null;
  summary: string | null;
  chapters: Chapter[];
  transcript: Blocks;
  captions: MediaFile | null;
  series: { slug: string; title: string } | null;
  links: EditorialLink[];
  sources: SourceRef[];
  approved: boolean;
  updatedAt: string | null;
  publishedAt: string | null;
}

export interface AudioRecording {
  documentId: string;
  slug: string;
  title: string;
  file: MediaFile | null;
  durationSeconds: number | null;
  recordedAt: string | null;
  summary: string | null;
  chapters: Chapter[];
  transcript: Blocks;
  series: { slug: string; title: string } | null;
  links: EditorialLink[];
  sources: SourceRef[];
  approved: boolean;
  updatedAt: string | null;
  publishedAt: string | null;
}

export interface JourneyStep {
  title: string | null;
  note: string | null;
  targetAnchor: string | null;
  startSeconds: number | null;
  target: LinkTarget;
}

export interface Journey {
  documentId: string;
  slug: string;
  title: string;
  intro: string | null;
  steps: JourneyStep[];
  ending: Blocks;
  approved: boolean;
  updatedAt: string | null;
  publishedAt: string | null;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface LegacySource {
  label: string;
  url: string | null;
  kind: string | null;
  reference: string | null;
}

export interface DivineNameDetail {
  documentId: string;
  slug: string;
  number: number | null;
  arabic: string;
  transliteration: string | null;
  quickAnswer: string | null;
  /** Legacy CKEditor HTML — rendered as structured plain text only. */
  legacyBody: string | null;
  sections: Section[];
  marginLinks: EditorialLink[];
  nextStep: EditorialLink | null;
  faqs: FaqItem[];
  legacySources: LegacySource[];
  audio: MediaFile | null;
  lastReviewedAt: string | null;
  approved: boolean;
  seo: SeoFields | null;
  updatedAt: string | null;
  publishedAt: string | null;
}

export interface NameIndexEntry {
  documentId: string;
  slug: string;
  number: number | null;
  arabic: string;
  transliteration: string | null;
  approved: boolean;
  updatedAt: string | null;
}

export interface ReadingHome {
  title: string | null;
  intro: string | null;
  startingPoint: EditorialLink | null;
  journey: JourneyRef | null;
  sequence: EditorialLink[];
  seo: SeoFields | null;
  updatedAt: string | null;
}

export interface SurahMetaEntry {
  number: number;
  name: string;
  ayahCount: number | null;
}
