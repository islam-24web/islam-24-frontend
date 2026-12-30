import type { Metadata } from "next";
import { draftMode } from "next/headers";
import { notFound } from "next/navigation";
import { getVideo } from "@/lib/content/queries";
import { pageMeta } from "@/lib/seo/meta";
import { getSiteUrl } from "@/lib/seo/site";
import { PageJsonLd } from "@/lib/seo/schema/page-graph";
import { breadcrumbNode, mediaNode, webPageNode } from "@/lib/seo/schema/reading";
import { blocksToPlainText } from "@/lib/content/blocks";
import { formatTimeServer, formatDate } from "@/lib/reader/time";
import { youTubeEmbedUrl, youTubeWatchUrl } from "@/lib/media/youtube";
import Breadcrumb from "@/components/reader/Breadcrumb";
import ReturnTrail from "@/components/reader/ReturnTrail";
import SaveToggle from "@/components/reader/SaveToggle";
import EditorPanel from "@/components/reader/EditorPanel";
import VideoFacade from "@/components/media/VideoFacade";
import VideoChapterList from "@/components/media/VideoChapterList";
import Transcript from "@/components/content/Transcript";
import { RelatedLinks, SourcesList } from "@/components/reader/RelatedLinks";

export const revalidate = 600;
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ t?: string }> };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug } = await props.params;
  const preview = (await draftMode()).isEnabled;
  const v = await getVideo(slug, { preview });
  if (!v) return { title: "غير موجود", robots: { index: false } };
  return pageMeta({ path: `/videos/${v.slug}`, title: v.title, description: v.summary, image: v.poster?.url, noindex: preview });
}

export default async function VideoPage(props: Props) {
  const { slug } = await props.params;
  const { t } = await props.searchParams;
  const preview = (await draftMode()).isEnabled;
  const v = await getVideo(slug, { preview });
  if (!v) notFound();
  const n = Number(t);
  const start = Number.isFinite(n) && n > 0 && (!v.durationSeconds || n < v.durationSeconds) ? Math.floor(n) : null;
  const url = `${getSiteUrl()}/videos/${v.slug}`;
  const missing = [
    !v.approved && "هذه النسخة لم تُعتمد بعد.",
    !v.poster && "لا توجد صورة غلاف؛ تُعرض لوحة محايدة (لا نطلب صورة من يوتيوب قبل التشغيل).",
    !v.chapters.length && "لا توجد فصول.",
    !v.summary && "لا يوجد ملخص.",
  ].filter(Boolean) as string[];

  return (
    <>
      <ReturnTrail here={`/videos/${v.slug}`} />
      <article className="r-container" style={{ paddingBlock: "2.5rem 4rem", maxInlineSize: "60rem" }}>
        <Breadcrumb items={[{ href: "/", label: "الرئيسية" }, { href: "/videos", label: "المشاهدة" }]} />
        {preview && <EditorPanel items={missing} />}
        <header style={{ marginBlockEnd: "1.25rem" }}>
          <p className="r-eyebrow">فيديو{v.series ? <> · <bdi>{v.series.title}</bdi></> : null}</p>
          <h1 className="r-h1">{v.title}</h1>
          <p className="r-citation">
            {v.durationSeconds ? <>المدة <span className="r-time">{formatTimeServer(v.durationSeconds)}</span></> : null}
            {v.originalDate ? <> · نُشر أصلًا في <time dateTime={v.originalDate}>{formatDate(v.originalDate)}</time></> : null}
          </p>
        </header>
        <VideoFacade youtubeId={v.youtubeId} title={v.title} posterUrl={v.poster?.url} start={start} duration={v.durationSeconds} />
        <div style={{ marginBlockStart: "1rem" }}><SaveToggle kind="video" path={`/videos/${v.slug}`} /></div>
        <div className="r-narrow" style={{ marginInline: 0 }}>
          {v.summary && <p className="r-lede" style={{ marginBlockStart: "1.5rem" }}>{v.summary}</p>}
          {v.chapters.length > 0 && (
            <section aria-labelledby="ch-h" style={{ marginBlockStart: "2rem" }}>
              <h2 id="ch-h" className="r-h3">الفصول</h2>
              <VideoChapterList slug={v.slug} chapters={v.chapters} />
            </section>
          )}
          <RelatedLinks links={v.links} />
          <SourcesList sources={v.sources} />
          <Transcript blocks={v.transcript} idPrefix="tr" />
        </div>
      </article>
      {!preview && (
        <PageJsonLd graph={[
          webPageNode({ url, name: v.title, description: v.summary, dateModified: v.updatedAt, datePublished: v.publishedAt, aboutId: `${url}#media` }),
          breadcrumbNode(url, [{ name: "الرئيسية", url: getSiteUrl() }, { name: "المشاهدة", url: `${getSiteUrl()}/videos` }, { name: v.title, url }]),
          // VideoObject only with the fields Google requires: name, thumbnail, uploadDate.
          ...(v.poster?.url && (v.originalDate || v.publishedAt)
            ? [mediaNode({ kind: "VideoObject", url, name: v.title, description: v.summary, uploadDate: v.originalDate ?? v.publishedAt, durationSeconds: v.durationSeconds, thumbnailUrl: v.poster.url, embedUrl: youTubeEmbedUrl(v.youtubeId).replace(/\?.*$/, ""), contentUrl: youTubeWatchUrl(v.youtubeId), transcript: blocksToPlainText(v.transcript) || null })]
            : []),
        ]} />
      )}
    </>
  );
}
