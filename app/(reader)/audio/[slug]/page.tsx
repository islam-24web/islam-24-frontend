import type { Metadata } from "next";
import { draftMode } from "next/headers";
import { notFound } from "next/navigation";
import { getAudio } from "@/lib/content/queries";
import { trackOf } from "@/lib/reader/tracks";
import { pageMeta } from "@/lib/seo/meta";
import { getSiteUrl } from "@/lib/seo/site";
import { PageJsonLd } from "@/lib/seo/schema/page-graph";
import { breadcrumbNode, mediaNode, webPageNode } from "@/lib/seo/schema/reading";
import { blocksToPlainText } from "@/lib/content/blocks";
import { formatTimeServer, formatDate } from "@/lib/reader/time";
import Breadcrumb from "@/components/reader/Breadcrumb";
import ReturnTrail from "@/components/reader/ReturnTrail";
import SaveToggle from "@/components/reader/SaveToggle";
import EditorPanel from "@/components/reader/EditorPanel";
import { AudioChapterList, PlayAudioButton } from "@/components/media/AudioControls";
import Transcript from "@/components/content/Transcript";
import { RelatedLinks, SourcesList } from "@/components/reader/RelatedLinks";

export const revalidate = 600;
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ t?: string }> };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug } = await props.params;
  const preview = (await draftMode()).isEnabled;
  const a = await getAudio(slug, { preview });
  if (!a) return { title: "غير موجود", robots: { index: false } };
  return pageMeta({ path: `/audio/${a.slug}`, title: a.title, description: a.summary, noindex: preview });
}

export default async function AudioPage(props: Props) {
  const { slug } = await props.params;
  const { t } = await props.searchParams;
  const preview = (await draftMode()).isEnabled;
  const a = await getAudio(slug, { preview });
  if (!a) notFound();
  const track = trackOf(a);
  const startAt = Number(t);
  const start = Number.isFinite(startAt) && startAt > 0 && (!a.durationSeconds || startAt < a.durationSeconds) ? Math.floor(startAt) : null;
  const url = `${getSiteUrl()}/audio/${a.slug}`;
  const missing = [
    !a.approved && "هذه النسخة لم تُعتمد بعد.",
    !a.file && "لم يُرفع ملف صوتي.",
    !a.chapters.length && "لا توجد فصول.",
    !a.summary && "لا يوجد ملخص.",
  ].filter(Boolean) as string[];

  return (
    <>
      <ReturnTrail here={`/audio/${a.slug}`} />
      <article className="r-container r-narrow" style={{ paddingBlock: "2.5rem 4rem" }}>
        <Breadcrumb items={[{ href: "/", label: "الرئيسية" }, { href: "/audio", label: "الاستماع" }]} />
        {preview && <EditorPanel items={missing} />}
        <header style={{ marginBlockEnd: "1.5rem" }}>
          <p className="r-eyebrow">تسجيل صوتي{a.series ? <> · <bdi>{a.series.title}</bdi></> : null}</p>
          <h1 className="r-h1">{a.title}</h1>
          <p className="r-citation">
            {a.durationSeconds ? <>المدة <span className="r-time">{formatTimeServer(a.durationSeconds)}</span></> : null}
            {a.recordedAt ? <> · سُجّل في <time dateTime={a.recordedAt}>{formatDate(a.recordedAt)}</time></> : null}
          </p>
        </header>

        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
          {track ? <PlayAudioButton track={track} start={start} /> : <p className="r-empty" role="status">الملف الصوتي غير متاح حاليًا.</p>}
          <SaveToggle kind="audio" path={`/audio/${a.slug}`} />
        </div>

        {a.summary && <p className="r-lede" style={{ marginBlockStart: "1.5rem" }}>{a.summary}</p>}
        {track && track.chapters.length > 0 && (
          <section aria-labelledby="ch-h" style={{ marginBlockStart: "2rem" }}>
            <h2 id="ch-h" className="r-h3">الفصول</h2>
            <AudioChapterList track={track} />
          </section>
        )}
        <RelatedLinks links={a.links} />
        <SourcesList sources={a.sources} />
        <Transcript blocks={a.transcript} idPrefix="tr" />
      </article>
      {!preview && (
        <PageJsonLd graph={[
          webPageNode({ url, name: a.title, description: a.summary, dateModified: a.updatedAt, datePublished: a.publishedAt, aboutId: `${url}#media` }),
          breadcrumbNode(url, [{ name: "الرئيسية", url: getSiteUrl() }, { name: "الاستماع", url: `${getSiteUrl()}/audio` }, { name: a.title, url }]),
          mediaNode({ kind: "AudioObject", url, name: a.title, description: a.summary, uploadDate: a.recordedAt ?? a.publishedAt, durationSeconds: a.durationSeconds, contentUrl: a.file?.url ?? null, transcript: blocksToPlainText(a.transcript) || null }),
        ]} />
      )}
    </>
  );
}
