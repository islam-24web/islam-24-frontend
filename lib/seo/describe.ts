/**
 * One-line description built only from what is published, so llms.txt never
 * promises sections that do not exist. Owner should review the wording.
 */
export function describeSite(has: { names: boolean; quran: boolean; audio: boolean; video: boolean }): string {
  const parts: string[] = [];
  if (has.names) parts.push("بأسمائه الحسنى");
  if (has.quran) parts.push("وبمقاطع قرآنية يُذكر فيها");
  const media = [has.audio && "تسجيلات صوتية", has.video && "مقاطع فيديو"].filter(Boolean).join(" و");
  const base = parts.length ? `موقع عربي لمعرفة الله ${parts.join("، ")}` : "موقع عربي لمعرفة الله";
  return `${base}${media ? `، مع ${media} لصاحب الموقع` : ""}.`;
}
