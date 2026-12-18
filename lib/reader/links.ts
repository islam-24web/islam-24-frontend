/** Pure helpers to present editorial links: hrefs, labels, grouping. */
import type { EditorialLink, LinkTarget, RelationType, TargetKind } from "../content/types";
import { quranRefLabel } from "../quran/reference";

export const RELATION_LABEL: Record<RelationType, string> = {
  direct_occurrence: "ورود نصي مباشر",
  editorial_association: "ارتباط تحريري",
  explains: "شرح",
  recording: "تسجيل",
  source: "مصدر",
  next_step: "الخطوة التالية",
};

export const KIND_LABEL: Record<TargetKind, string> = {
  name: "اسم",
  passage: "مقطع قرآني",
  article: "مقالة",
  video: "فيديو",
  audio: "تسجيل صوتي",
  source: "مصدر",
  journey: "رحلة",
};

export function targetHref(t: LinkTarget, anchor?: string | null, startSeconds?: number | null): string {
  const hash = anchor ? `#${anchor}` : "";
  const time = startSeconds && startSeconds > 0 ? `?t=${Math.floor(startSeconds)}` : "";
  switch (t.kind) {
    case "name": return `/asma-allah/${t.ref.slug}${hash}`;
    case "passage": return `/quran/${t.ref.slug}`;
    case "article": return `/article/${t.ref.slug}${hash}`;
    case "video": return `/videos/${t.ref.slug}${time}`;
    case "audio": return `/audio/${t.ref.slug}${time}`;
    case "source": return `/sources#${t.ref.slug}`;
    case "journey": return `/journeys/${t.ref.slug}`;
  }
}

export function linkHref(l: EditorialLink): string {
  return targetHref(l.target, l.targetAnchor, l.startSeconds);
}

export function targetTitle(t: LinkTarget): string {
  switch (t.kind) {
    case "name": return t.ref.arabic;
    case "passage": return t.ref.heading ?? passageCitation(t.ref);
    case "article": case "video": case "audio": case "source": case "journey": return t.ref.title;
  }
}

export function passageCitation(p: { surah: number; ayahStart: number; ayahEnd: number }, surahName?: string | null): string {
  const label = quranRefLabel(p);
  return surahName ? `${surahName} ${label}` : label;
}

/** Chapter title when the link starts at an owner-supplied chapter. */
export function chapterAt(l: EditorialLink): string | null {
  if ((l.target.kind !== "audio" && l.target.kind !== "video") || l.startSeconds === null) return null;
  const c = l.target.ref.chapters.find((ch) => ch.startSeconds === l.startSeconds);
  return c?.title ?? null;
}

export function groupBySection(links: EditorialLink[]): Map<string, EditorialLink[]> {
  const m = new Map<string, EditorialLink[]>();
  for (const l of links) {
    if (!l.sectionId) continue;
    m.set(l.sectionId, [...(m.get(l.sectionId) ?? []), l]);
  }
  return m;
}
