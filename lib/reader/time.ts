import { toArabicDigits } from "../quran/reference";

/**
 * Reading UI numbers use Arabic-Indic digits throughout (dates, counts,
 * timecodes) so a line never mixes ٢:١٥ with 0:20. The brand «إسلام 24» is a
 * name and is left as written.
 */
export function formatTime(total: number): string {
  if (!Number.isFinite(total) || total < 0) return "٠:٠٠";
  const s = Math.floor(total % 60).toString().padStart(2, "0");
  const m = Math.floor((total / 60) % 60);
  const h = Math.floor(total / 3600);
  return toArabicDigits(h ? `${h}:${m.toString().padStart(2, "0")}:${s}` : `${m}:${s}`);
}

/** Kept for existing server imports. */
export const formatTimeServer = formatTime;

/** Long Arabic date in UTC (so server and browser agree), e.g. «٥ ديسمبر ٢٠٢٦». */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("ar-u-nu-arab", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

export function formatCount(n: number): string {
  return toArabicDigits(n);
}
