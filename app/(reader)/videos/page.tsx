import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listVideos } from "@/lib/content/queries";
import { pageMeta, pageParam } from "@/lib/seo/meta";
import Breadcrumb from "@/components/reader/Breadcrumb";
import HubJsonLd from "@/components/reader/HubJsonLd";
import MediaList from "@/components/reader/MediaList";
import Pager from "@/components/reader/Pager";

export const revalidate = 600;
type Props = { searchParams: Promise<{ page?: string }> };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const page = pageParam((await props.searchParams).page);
  return pageMeta({ path: page > 1 ? "/videos?page=" + page : "/videos", title: "المشاهدة", description: "مقاطع فيديو منشورة في الموقع، تُشغَّل من يوتيوب بوضع الخصوصية المحسّن عند الضغط فقط." });
}

export default async function Index(props: Props) {
  const page = pageParam((await props.searchParams).page);
  const list = await listVideos({ page, pageSize: 20 });
  // An empty section is not a page: no shell, no "coming soon".
  if (list.items.length === 0) notFound();
  return (
    <div className="r-container r-narrow" style={{ paddingBlock: "2.5rem 4rem" }}>
      <Breadcrumb items={[{ href: "/", label: "الرئيسية" }, { href: "/media", label: "استمع وشاهد" }]} />
      <h1 className="r-h1">المشاهدة</h1>
      <p className="r-lede" style={{ marginBlockEnd: "2rem" }}>مقاطع فيديو منشورة في الموقع، تُشغَّل من يوتيوب بوضع الخصوصية المحسّن عند الضغط فقط.</p>
      <MediaList items={list.items.map((m) => ({ href: "/videos/" + m.slug, title: m.title, summary: m.summary, durationSeconds: m.durationSeconds, kind: "video" }))} />
      <Pager base="/videos" page={page} pageCount={list.pageCount} />
      <HubJsonLd path={"/videos"} name={"المشاهدة"} items={list.items.map((m) => ({ path: `/videos/${m.slug}`, name: m.title }))} />
    </div>
  );
}
