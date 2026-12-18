import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listPassages, listSurahMeta } from "@/lib/content/queries";
import { pageMeta, pageParam } from "@/lib/seo/meta";
import { passageCitation } from "@/lib/reader/links";
import Breadcrumb from "@/components/reader/Breadcrumb";
import HubJsonLd from "@/components/reader/HubJsonLd";
import Pager from "@/components/reader/Pager";
import QuranRefForm from "@/components/reader/QuranRefForm";

export const revalidate = 600;
type Props = { searchParams: Promise<{ page?: string }> };

export async function generateMetadata(props: Props): Promise<Metadata> {
  if (process.env.QURAN_HUB !== "on") return {};
  const page = pageParam((await props.searchParams).page);
  return pageMeta({ path: page > 1 ? `/quran?page=${page}` : "/quran", title: "مقاطع من القرآن", description: "مقاطع قرآنية مختارة يُذكر فيها الله تعالى، مرتبطة بصفحات الأسماء والتسجيلات في الموقع. هذه مجموعة مختارة وليست حصرًا." });
}

export default async function QuranHub(props: Props) {
  // The legacy /quran redirect stays in force until the owner turns this on.
  if (process.env.QURAN_HUB !== "on") notFound();
  const page = pageParam((await props.searchParams).page);
  const [list, surahs] = await Promise.all([listPassages({ page, pageSize: 30 }), listSurahMeta()]);
  if (!list.items.length) notFound();
  return (
    <div className="r-container r-narrow" style={{ paddingBlock: "2.5rem 4rem" }}>
      <Breadcrumb items={[{ href: "/", label: "الرئيسية" }]} />
      <h1 className="r-h1">مقاطع من القرآن</h1>
      <p className="r-lede">مقاطع مختارة يُذكر فيها الله تعالى، مع ما يرتبط بها في الموقع. هذه مجموعة مختارة وليست حصرًا لكل المواضع.</p>
      <QuranRefForm />
      <ul className="r-list" style={{ marginBlockStart: "2rem" }}>
        {list.items.map((p) => (
          <li key={p.slug}>
            <Link className="r-list-link" href={`/quran/${p.slug}`}>
              <span className="r-list-meta">{passageCitation(p, surahs.get(p.surah)?.name)}</span>
              {p.heading && <span className="r-list-title">{p.heading}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <Pager base="/quran" page={page} pageCount={list.pageCount} />
      <HubJsonLd path={"/quran"} name={"مقاطع من القرآن"} items={list.items.map((p) => ({ path: `/quran/${p.slug}`, name: passageCitation(p, surahs.get(p.surah)?.name) }))} />
    </div>
  );
}
