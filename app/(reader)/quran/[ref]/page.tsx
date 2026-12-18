import type { Metadata } from "next";
import { draftMode } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPassage, getPassageBacklinks, listSurahMeta } from "@/lib/content/queries";
import { parseQuranRefSlug } from "@/lib/quran/reference";
import { passageCitation } from "@/lib/reader/links";
import { pageMeta } from "@/lib/seo/meta";
import { getSiteUrl } from "@/lib/seo/site";
import { PageJsonLd } from "@/lib/seo/schema/page-graph";
import { breadcrumbNode, webPageNode } from "@/lib/seo/schema/reading";
import { RichBlocks } from "@/components/content/RichBlocks";
import Breadcrumb from "@/components/reader/Breadcrumb";
import EditorPanel from "@/components/reader/EditorPanel";
import ReturnTrail from "@/components/reader/ReturnTrail";
import SaveToggle from "@/components/reader/SaveToggle";
import { RelatedLinks, SourceLine, SourcesList } from "@/components/reader/RelatedLinks";

export const revalidate = 600;
type Props = { params: Promise<{ ref: string }> };

async function load(ref: string, preview: boolean) {
  if (!parseQuranRefSlug(ref)) return null;
  return getPassage(ref, { preview });
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { ref } = await props.params;
  const preview = (await draftMode()).isEnabled;
  const p = await load(ref, preview);
  if (!p) return { title: "غير موجود", robots: { index: false } };
  const surahs = await listSurahMeta();
  const cite = passageCitation(p, surahs.get(p.surah)?.name);
  return pageMeta({ path: `/quran/${p.slug}`, title: p.heading ? `${p.heading} — ${cite}` : cite, noindex: preview });
}

export default async function PassagePage(props: Props) {
  const { ref } = await props.params;
  const preview = (await draftMode()).isEnabled;
  const p = await load(ref, preview);
  if (!p) notFound();
  const [surahs, backlinks] = await Promise.all([listSurahMeta(), getPassageBacklinks(p.documentId, { preview })]);
  const cite = passageCitation(p, surahs.get(p.surah)?.name);
  const url = `${getSiteUrl()}/quran/${p.slug}`;
  const hub = process.env.QURAN_HUB === "on";

  return (
    <>
      <ReturnTrail here={`/quran/${p.slug}`} />
      <article className="r-container r-narrow" style={{ paddingBlock: "2.5rem 4rem" }}>
        <Breadcrumb items={[{ href: "/", label: "الرئيسية" }, ...(hub ? [{ href: "/quran", label: "مقاطع من القرآن" }] : [])]} />
        {preview && <EditorPanel items={[
          !p.approved && "هذا المقطع لم يُعتمد بعد.",
          !p.textEdition && "لم تُحدَّد طبعة النص؛ لذلك لا يُعرض النص القرآني (يُعرض فقط مع طبعة موثّقة).",
        ].filter(Boolean) as string[]} />}
        <p className="r-eyebrow">مقطع قرآني</p>
        <h1 className="r-h1">{p.heading ?? cite}</h1>
        {p.heading && <p className="r-citation">{cite}</p>}

        {p.arabicText && p.textEdition && (
          <figure className="r-quran-block" style={{ marginBlock: "2rem" }}>
            <blockquote className="r-quran" lang="ar">{p.arabicText}</blockquote>
            <figcaption className="r-citation">طبعة النص: <SourceLine s={p.textEdition} /></figcaption>
          </figure>
        )}
        <SaveToggle kind="passage" path={`/quran/${p.slug}`} />

        {p.editorialNote.length > 0 && <div className="r-reading" style={{ marginBlockStart: "2rem" }}><RichBlocks blocks={p.editorialNote} idPrefix="note" /></div>}
        <RelatedLinks links={p.links} />
        {backlinks.length > 0 && (
          <section aria-labelledby="bl-h" style={{ marginBlockStart: "2.5rem" }}>
            <h2 id="bl-h" className="r-h3">يُحال إلى هذا المقطع من</h2>
            <ul className="r-list">
              {backlinks.map((b, i) => (
                <li key={i}>
                  <Link className="r-list-link" href={`/asma-allah/${b.nameSlug}${b.sectionId ? `#${b.sectionId}` : ""}`}>
                    <span className="r-list-title">{b.nameArabic}</span>
                    {b.label && <span className="r-muted" style={{ display: "block" }}>{b.label}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <SourcesList sources={p.sources} />
      </article>
      {!preview && <PageJsonLd graph={[webPageNode({ url, name: p.heading ?? cite, dateModified: p.updatedAt, datePublished: p.publishedAt }), breadcrumbNode(url, [{ name: "الرئيسية", url: getSiteUrl() }, { name: cite, url }])]} />}
    </>
  );
}
