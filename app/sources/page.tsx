import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listSources } from "@/lib/content/queries";
import { pageMeta } from "@/lib/seo/meta";
import Breadcrumb from "@/components/reader/Breadcrumb";
import HubJsonLd from "@/components/reader/HubJsonLd";
import { SourceLine } from "@/components/reader/RelatedLinks";

export const revalidate = 3600;
export const metadata: Metadata = pageMeta({ path: "/sources", title: "المصادر", description: "قائمة المصادر والطبعات المعتمدة التي يُحال إليها في صفحات الموقع." });

export default async function Sources() {
  const list = await listSources();
  if (!list.length) notFound();
  return (
    <div className="r-container r-narrow" style={{ paddingBlock: "2.5rem 4rem" }}>
      <Breadcrumb items={[{ href: "/", label: "الرئيسية" }]} />
      <h1 className="r-h1">المصادر</h1>
      <p className="r-lede" style={{ marginBlockEnd: "2rem" }}>المصادر والطبعات التي يُحال إليها في صفحات الموقع.</p>
      <ul className="r-list">
        {list.map((s) => (
          <li key={s.documentId} id={s.slug} style={{ paddingBlock: "1rem", scrollMarginBlockStart: "6rem" }}>
            <SourceLine s={s} />
          </li>
        ))}
      </ul>
      <HubJsonLd path={"/sources"} name={"المصادر"} items={[]} />
    </div>
  );
}
