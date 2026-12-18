import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listJourneys } from "@/lib/content/queries";
import { pageMeta } from "@/lib/seo/meta";
import Breadcrumb from "@/components/reader/Breadcrumb";
import HubJsonLd from "@/components/reader/HubJsonLd";

export const revalidate = 600;
export const metadata: Metadata = pageMeta({ path: "/journeys", title: "الرحلات", description: "مسارات قراءة مرتّبة يعدّها صاحب الموقع، تنتقل فيها خطوة خطوة بين صفحات الموقع." });

export default async function Journeys() {
  const list = await listJourneys();
  if (!list.length) notFound();
  return (
    <div className="r-container r-narrow" style={{ paddingBlock: "2.5rem 4rem" }}>
      <Breadcrumb items={[{ href: "/", label: "الرئيسية" }]} />
      <h1 className="r-h1">الرحلات</h1>
      <p className="r-lede" style={{ marginBlockEnd: "2rem" }}>مسارات قراءة مرتّبة؛ كل رحلة خطوات قليلة تنتقل فيها بين صفحات الموقع.</p>
      <ul className="r-list">
        {list.map((j) => (
          <li key={j.slug}>
            <Link className="r-list-link" href={`/journeys/${j.slug}`}>
              <span className="r-list-title">{j.title}</span>
              {j.intro && <span className="r-muted" style={{ display: "block" }}>{j.intro}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <HubJsonLd path={"/journeys"} name={"الرحلات"} items={list.map((j) => ({ path: `/journeys/${j.slug}`, name: j.title }))} />
    </div>
  );
}
