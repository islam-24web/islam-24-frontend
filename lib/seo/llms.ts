import "server-only";
import { getSectionPresenceStrict as getSectionPresence, listJourneys, listNames, listPublicSlugs, TAGS } from "@/lib/content/queries";
import { getSiteUrl } from "@/lib/seo/site";
import { describeSite } from "./describe";

/**
 * llms.txt is built only from owner-approved records. Nothing here describes
 * religious content in our own words: it lists titles the owner wrote and
 * the site's structure. Throws on CMS failure so ISR keeps the last good file.
 */
export async function buildLlms(full: boolean): Promise<string> {
  const site = getSiteUrl();
  const [names, presence, journeys, passages, videos, audio] = await Promise.all([
    listNames(), getSectionPresence(), listJourneys(),
    listPublicSlugs("/quran-passages", TAGS.passages),
    listPublicSlugs("/videos", TAGS.videos),
    listPublicSlugs("/audio-recordings", TAGS.audio),
  ]);
  const approvedNames = names.filter((n) => n.approved);
  const lines: string[] = [
    "# إسلام 24",
    "",
    `> ${describeSite({ names: !!presence.names, quran: !!presence.quran, audio: audio.length > 0, video: videos.length > 0 })}`,
    "",
    "## How to cite",
    "- Cite the canonical page URL. Each Name page section has a stable anchor (e.g. #section-id).",
    "- Qur'anic text on passage pages is shown with its stated text edition; cite the edition with the reference.",
    "- Curated passage lists are selections, not exhaustive occurrence lists.",
    "",
    "## Entry points",
    `- [Home](${site}/)`,
  ];
  if (presence.names) lines.push(`- [أسماء الله الحسنى](${site}/asma-allah)`);
  if (presence.quran && process.env.QURAN_HUB === "on") lines.push(`- [مقاطع من القرآن](${site}/quran)`);
  if (videos.length || audio.length) lines.push(`- [استمع وشاهد](${site}/media)`);
  if (journeys.length) lines.push(`- [الرحلات](${site}/journeys)`);
  if (presence.sources) lines.push(`- [المصادر](${site}/sources)`);
  lines.push(`- [Search](${site}/search)`);

  if (approvedNames.length) {
    lines.push("", "## Names (reviewed pages)");
    for (const n of approvedNames) lines.push(`- [${n.arabic}](${site}/asma-allah/${n.slug})`);
  }
  if (journeys.length) {
    lines.push("", "## Journeys");
    for (const j of journeys) lines.push(`- [${j.title}](${site}/journeys/${j.slug})`);
  }
  if (full) {
    const block = (title: string, prefix: string, list: { slug: string }[]) => {
      if (!list.length) return;
      lines.push("", `## ${title}`);
      for (const e of list) lines.push(`- ${site}${prefix}/${e.slug}`);
    };
    block("Qur'anic passages", "/quran", passages);
    block("Audio", "/audio", audio);
    block("Video", "/videos", videos);
  }
  lines.push("");
  return lines.join("\n");
}
