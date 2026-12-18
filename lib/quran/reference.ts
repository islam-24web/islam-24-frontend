/**
 * Qur'anic reference structure: surah number and an ayah range.
 *
 * This validates FORMAT only (1–114, positive ayahs, start ≤ end). If the
 * owner supplies surah metadata (ayah counts) the range is also checked
 * against it. Passing validation never means the quoted text was verified.
 */
import { toAsciiDigits } from "../arabic/normalize";

export interface QuranRef {
  surah: number;
  ayahStart: number;
  ayahEnd: number;
}

export interface SurahMeta {
  number: number;
  ayahCount: number;
}

const REF_RE = /^\s*(\d{1,3})\s*[:：.\/]\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?\s*$/;

export function parseQuranRef(raw: string): QuranRef | null {
  const m = REF_RE.exec(toAsciiDigits(raw ?? ""));
  if (!m) return null;
  const ref = { surah: Number(m[1]), ayahStart: Number(m[2]), ayahEnd: Number(m[3] ?? m[2]) };
  return validateQuranRef(ref).ok ? ref : null;
}

export function validateQuranRef(
  ref: QuranRef,
  meta?: SurahMeta | null,
): { ok: true } | { ok: false; reason: "surah" | "ayah" | "order" | "range" } {
  const ints = [ref.surah, ref.ayahStart, ref.ayahEnd].every((n) => Number.isInteger(n));
  if (!ints || ref.surah < 1 || ref.surah > 114) return { ok: false, reason: "surah" };
  if (ref.ayahStart < 1 || ref.ayahEnd < 1) return { ok: false, reason: "ayah" };
  if (ref.ayahEnd < ref.ayahStart) return { ok: false, reason: "order" };
  if (meta && meta.number === ref.surah && ref.ayahEnd > meta.ayahCount) return { ok: false, reason: "range" };
  return { ok: true };
}

/** Stable permalink slug: "2-255" or "2-255-257". */
export function quranRefSlug(ref: QuranRef): string {
  return ref.ayahEnd === ref.ayahStart
    ? `${ref.surah}-${ref.ayahStart}`
    : `${ref.surah}-${ref.ayahStart}-${ref.ayahEnd}`;
}

export function parseQuranRefSlug(slug: string): QuranRef | null {
  const m = /^(\d{1,3})-(\d{1,3})(?:-(\d{1,3}))?$/.exec(slug);
  if (!m) return null;
  const ref = { surah: Number(m[1]), ayahStart: Number(m[2]), ayahEnd: Number(m[3] ?? m[2]) };
  return validateQuranRef(ref).ok ? ref : null;
}

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
export function toArabicDigits(n: number | string): string {
  return String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
}

/** Citation label in Arabic digits, e.g. "٢:٢٥٥" or "٢:٢٥٥–٢٥٧". */
export function quranRefLabel(ref: QuranRef): string {
  const range = ref.ayahEnd === ref.ayahStart ? `${ref.ayahStart}` : `${ref.ayahStart}–${ref.ayahEnd}`;
  return toArabicDigits(`${ref.surah}:${range}`);
}
