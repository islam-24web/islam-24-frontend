import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listNames } from "@/lib/content/queries";
import { nameListed, namesScope } from "@/lib/content/policy";
import { normalizeArabic } from "@/lib/arabic/normalize";
import { toArabicDigits } from "@/lib/quran/reference";
import { pageMeta } from "@/lib/seo/meta";
import { getSiteUrl } from "@/lib/seo/site";
import { PageJsonLd } from "@/lib/seo/schema/page-graph";
import { breadcrumbNode, webPageNode } from "@/lib/seo/schema/reading";
import { buildItemList } from "@/lib/seo/schema/item-list";
import Breadcrumb from "@/components/reader/Breadcrumb";
import NamesFilter from "@/components/reader/NamesFilter";

export const revalidate = 600;
const PATH = "/asma-allah";

export const metadata: Metadata = pageMeta({
  path: PATH,
  title: "أسماء الله الحسنى",
  description: "فهرس أسماء الله الحسنى المنشورة في الموقع، لكل اسم صفحة مستقلة.",
});

export default async function NamesIndex() {
  const scope = namesScope();
  const names = (await listNames()).filter((n) => nameListed(n, scope));
  if (!names.length) notFound();
  const url = `${getSiteUrl()}${PATH}`;
  return (
    <>
      <div className="r-container" style={{ paddingBlock: "2.5rem 4rem" }}>
        <Breadcrumb items={[{ href: "/", label: "الرئيسية" }]} />
        <h1 className="r-h1">أسماء الله الحسنى</h1>
        <p className="r-lede" style={{ maxInlineSize: "38rem" }}>لكل اسم صفحة مستقلة. اكتب جزءًا من الاسم للتصفية؛ التشكيل اختياري.</p>
        <NamesFilter count={names.length} />
        <ul className="r-names-grid" id="names-grid">
          {names.map((n) => (
            <li key={n.slug} data-k={`${normalizeArabic(n.arabic)} ${(n.transliteration ?? "").toLowerCase()} ${n.number ?? ""}`}>
              <Link href={`${PATH}/${n.slug}`}>
                {n.number !== null && <span className="r-name-num">{toArabicDigits(n.number)}</span>}
                <span className="r-name-cell">{n.arabic}</span>
                {n.transliteration && <span className="r-muted r-ltr" style={{ fontSize: "var(--step--1)" }}>{n.transliteration}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <PageJsonLd graph={[
        webPageNode({ url, name: "أسماء الله الحسنى", type: "CollectionPage", aboutId: `${url}#list` }),
        breadcrumbNode(url, [{ name: "الرئيسية", url: getSiteUrl() }, { name: "أسماء الله الحسنى", url }]),
        { ...buildItemList(names.map((n) => ({ url: `${url}/${n.slug}`, name: n.arabic }))), "@id": `${url}#list` },
      ]} />
    </>
  );
}
