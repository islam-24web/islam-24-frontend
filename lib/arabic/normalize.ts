/**
 * Arabic search normalisation. Used ONLY to build search keys and to compare
 * a query with a stored search key. Display text is never normalised: sacred
 * text and quotations are always rendered from the verbatim field.
 */

// Tashkeel, Qur'anic annotation marks, superscript alef and tatweel.
const MARKS_RE = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ffـ]/g;
const ALEF_RE = /[آأإٱٲٳ]/g; // آ أ إ ٱ …
const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN_INDIC = "۰۱۲۳۴۵۶۷۸۹";

export function toAsciiDigits(input: string): string {
  return input.replace(/[٠-٩۰-۹]/g, (d) => {
    const i = ARABIC_INDIC.indexOf(d);
    return String(i >= 0 ? i : PERSIAN_INDIC.indexOf(d));
  });
}

export function stripArabicMarks(input: string): string {
  return input.normalize("NFC").replace(MARKS_RE, "");
}

export function normalizeArabic(input: string): string {
  return toAsciiDigits(stripArabicMarks(input))
    .replace(ALEF_RE, "ا")
    .replace(/ى/g, "ي") // ى → ي
    .replace(/ة/g, "ه") // ة → ه
    .replace(/ؤ/g, "و") // ؤ → و
    .replace(/ئ/g, "ي") // ئ → ي
    .replace(/[\u200c-\u200f\u202a-\u202e\u2066-\u2069]/g, "") // bidi/zero-width controls
    .toLowerCase()
    .replace(/[^\p{L}\p{N}:]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Ranks a candidate for a query: 3 exact verbatim match, 2 normalised prefix,
 * 1 normalised substring, 0 no match. Exact matches are always listed first.
 */
export function matchRank(candidate: string, query: string): 0 | 1 | 2 | 3 {
  const q = query.trim();
  if (!q || !candidate) return 0;
  if (candidate.includes(q)) return 3;
  const nc = normalizeArabic(candidate);
  const nq = normalizeArabic(q);
  if (!nq) return 0;
  if (nc.startsWith(nq) || nc.split(" ").some((w) => w.startsWith(nq))) return 2;
  return nc.includes(nq) ? 1 : 0;
}
