/**
 * The single publication policy for the reading experience.
 * Pages, search, related items, the reference API, sitemaps, llms.txt and
 * JSON-LD all call these functions — never their own ad-hoc checks.
 *
 *  - New content types (passages, media, journeys) are public only when the
 *    CMS returns them as published AND their review is "approved". The CMS
 *    refuses to publish an unapproved revision, so this is a second lock.
 *  - Legacy Names and articles keep their existing public URLs (preserved),
 *    but they are "connectable" (linked, recommended, featured, listed in
 *    llms.txt) only after the owner approves them in the new workflow.
 *  - Relationships are shown only when the ORIGIN record is approved and the
 *    target is itself public and connectable.
 *  - Preview (Draft Mode, owner only) shows everything, flagged.
 */
import type { EditorialLink } from "./types";

export interface PolicyMode {
  preview: boolean;
}
export const PUBLIC: PolicyMode = { preview: false };

export function isPublicItem(item: { approved: boolean } | null | undefined, mode: PolicyMode = PUBLIC): boolean {
  if (!item) return false;
  return mode.preview || item.approved;
}

export function isConnectable(item: { approved: boolean } | null | undefined, mode: PolicyMode = PUBLIC): boolean {
  return isPublicItem(item, mode);
}

export function linkTargetVisible(link: Pick<EditorialLink, "target">, mode: PolicyMode = PUBLIC): boolean {
  if (mode.preview) return true;
  // Every target carries its own review status: published is not enough,
  // because a later edit or a direct write can leave a published row unapproved.
  return link.target.ref.approved;
}

/** Approval filter applied by the CMS before pagination (public mode only). */
export function approvedFilter(mode: PolicyMode = PUBLIC): Record<string, string> {
  return mode.preview ? {} : { "filters[review][status][$eq]": "approved" };
}

/** Sources/editions attached to an item: only approved ones are public. */
export function visibleSources<T extends { approved: boolean }>(list: T[], mode: PolicyMode = PUBLIC): T[] {
  return mode.preview ? list : list.filter((s) => s.approved);
}

export function visibleLinks(
  origin: { approved: boolean },
  links: EditorialLink[],
  mode: PolicyMode = PUBLIC,
): EditorialLink[] {
  if (!mode.preview && !origin.approved) return [];
  return links.filter((l) => linkTargetVisible(l, mode));
}

export type NamesScope = "all-published" | "approved-only";

/** Owner decision; defaults to keeping every published Name listed (existing behaviour). */
export function namesScope(raw: string | undefined = process.env.NAMES_INDEX_SCOPE): NamesScope {
  return raw === "approved-only" ? "approved-only" : "all-published";
}

export function nameListed(entry: { approved: boolean }, scope: NamesScope, mode: PolicyMode = PUBLIC): boolean {
  return mode.preview || scope === "all-published" || entry.approved;
}
