import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listAudio } from "@/lib/content/queries";
import { pageMeta, pageParam } from "@/lib/seo/meta";
import Breadcrumb from "@/components/reader/Breadcrumb";
import HubJsonLd from "@/components/reader/HubJsonLd";
import MediaList from "@/components/reader/MediaList";
import Pager from "@/components/reader/Pager";

export const revalidate = 600;
type Props = { searchParams: Promise<{ page?: string }> };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const page = pageParam((await props.searchParams).page);
  return pageMeta({ path: page > 1 ? "/audio?page=" + page : "/audio", title: "الاستماع", description: "تسجيلات صوتية منشورة في الموقع، لكل تسجيل فصول ونص مكتوب عند توفرهما." });
}

export default async function Index(props: Props) {
  const page = pageParam((await props.searchParams).page);
  const list = await listAudio({ page, pageSize: 20 });
  // An empty section is not a page: no shell, no "coming soon".
  if (list.items.length === 0) notFound();
  return (
    <div className="r-container r-narrow" style={{ paddingBlock: "2.5rem 4rem" }}>
      <Breadcrumb items={[{ href: "/", label: "الرئيسية" }, { href: "/media", label: "استمع وشاهد" }]} />
      <h1 className="r-h1">الاستماع</h1>
      <p className="r-lede" style={{ marginBlockEnd: "2rem" }}>تسجيلات صوتية منشورة في الموقع، لكل تسجيل فصول ونص مكتوب عند توفرهما.</p>
      <MediaList items={list.items.map((m) => ({ href: "/audio/" + m.slug, title: m.title, summary: m.summary, durationSeconds: m.durationSeconds, kind: "audio" }))} />
      <Pager base="/audio" page={page} pageCount={list.pageCount} />
      <HubJsonLd path={"/audio"} name={"الاستماع"} items={list.items.map((m) => ({ path: `/audio/${m.slug}`, name: m.title }))} />
    </div>
  );
}
