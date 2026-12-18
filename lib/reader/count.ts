import { toArabicDigits } from "../quran/reference";

/** Arabic count phrase with number agreement: خطوة واحدة، خطوتان، ٣ خطوات، ١١ خطوة. */
export function countPhrase(n: number, forms: { one: string; two: string; few: string; many: string }): string {
  if (n === 1) return forms.one;
  if (n === 2) return forms.two;
  const mod = n % 100;
  return `${toArabicDigits(n)} ${mod >= 3 && mod <= 10 ? forms.few : forms.many}`;
}

export const STEPS = { one: "خطوة واحدة", two: "خطوتان", few: "خطوات", many: "خطوة" };
