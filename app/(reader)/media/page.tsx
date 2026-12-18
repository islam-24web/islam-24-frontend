import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listAudio, listVideos } from "@/lib/content/queries";
import { pageMeta } from "@/lib/seo/meta";
import Breadcrumb from "@/components/reader/Breadcrumb";
import HubJsonLd from "@/components/reader/HubJsonLd";
import MediaList from "@/components/reader/MediaList";

export const revalidate = 600;
export const metadata: Metadata = pageMeta({ path: "/media", title: "استمع وشاهد", description: "أحدث التسجيلات الصوتية ومقاطع الفيديو المنشورة في الموقع." });

/** One navigation entry for media; each half appears only when it has items. */
export default async function MediaHub() {
  const [audio, videos] = await Promise.all([listAudio({ pageSize: 6 }), listVideos({ pageSize: 6 })]);
  if (!audio.items.length && !videos.items.length) notFound();
  return (
    <div className="r-container r-narrow" style={{ paddingBlock: "2.5rem 4rem" }}>
      <Breadcrumb items={[{ href: "/", label: "الرئيسية" }]} />
      <h1 className="r-h1">استمع وشاهد</h1>
      {audio.items.length > 0 && (
        <section aria-labelledby="a-h" style={{ marginBlockStart: "2rem" }}>
          <h2 id="a-h" className="r-h2">الاستماع</h2>
          <MediaList items={audio.items.map((m) => ({ href: `/audio/${m.slug}`, title: m.title, summary: m.summary, durationSeconds: m.durationSeconds, kind: "audio" }))} />
          {audio.total > audio.items.length && <p style={{ marginBlockStart: "1rem" }}><Link className="r-link" href="/audio">كل التسجيلات</Link></p>}
        </section>
      )}
      {videos.items.length > 0 && (
        <section aria-labelledby="v-h" style={{ marginBlockStart: "3rem" }}>
          <h2 id="v-h" className="r-h2">المشاهدة</h2>
          <MediaList items={videos.items.map((m) => ({ href: `/videos/${m.slug}`, title: m.title, summary: m.summary, durationSeconds: m.durationSeconds, kind: "video" }))} />
          {videos.total > videos.items.length && <p style={{ marginBlockStart: "1rem" }}><Link className="r-link" href="/videos">كل الفيديوهات</Link></p>}
        </section>
      )}
      <HubJsonLd path={"/media"} name={"استمع وشاهد"} items={[...audio.items.map((m) => ({ path: `/audio/${m.slug}`, name: m.title })), ...videos.items.map((m) => ({ path: `/videos/${m.slug}`, name: m.title }))]} />
    </div>
  );
}
