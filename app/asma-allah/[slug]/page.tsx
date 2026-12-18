import type { Metadata } from "next";
import { formatDate, formatCount } from "@/lib/reader/time";
import { draftMode } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getName, listNames } from "@/lib/content/queries";
import type { EditorialLink, DivineNameDetail } from "@/lib/content/types";
import { RichBlocks } from "@/components/content/RichBlocks";
import LegacyText from "@/components/content/LegacyText";
import ReaderShell, { type MediaCue } from "@/components/reader/ReaderShell";
import MarginNote from "@/components/reader/MarginNote";
import EditorPanel from "@/components/reader/EditorPanel";
import SaveToggle from "@/components/reader/SaveToggle";
import { groupBySection, linkHref, targetTitle, RELATION_LABEL } from "@/lib/reader/links";
import { getSiteUrl, DEFAULT_OG_IMAGE } from "@/lib/seo/site";
import { PageJsonLd } from "@/lib/seo/schema/page-graph";
import { articleNode, breadcrumbNode, nameTermNode, webPageNode } from "@/lib/seo/schema/reading";
import { blocksAreEmpty } from "@/lib/content/blocks";

const SITE_URL = getSiteUrl();
export const revalidate = 600;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  try {
    return (await listNames()).map((n) => ({ slug: n.slug }));
  } catch {
    return []; // rendered on demand once the CMS is reachable
  }
}

function clamp(text: string, max = 158) {
  return text.length <= max ? text : `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug } = await props.params;
  const preview = (await draftMode()).isEnabled;
  const name = await getName(slug, { preview });
  if (!name) return { title: "غير موجود", robots: { index: false } };
  const url = `${SITE_URL}/asma-allah/${name.slug}`;
  const description = name.seo?.description ?? (name.quickAnswer ? clamp(name.quickAnswer) : undefined);
  const title = name.seo?.title ?? `${name.arabic} — أسماء الله الحسنى`;
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: name.seo?.noIndex || preview ? { index: false, follow: !preview } : undefined,
    openGraph: { type: "article", url, title, description, images: [name.seo?.image?.url ? { url: name.seo.image.url } : { ...DEFAULT_OG_IMAGE }] },
  };
}

function missing(name: DivineNameDetail): string[] {
  const out: string[] = [];
  if (!name.approved) out.push("هذه النسخة لم تُعتمد بعد في سير العمل الجديد؛ لن تظهر روابطها ولن تُدرج في الرحلات أو الرئيسية.");
  if (name.sections.length === 0) out.push("لا توجد أقسام بمعرّفات ثابتة؛ يُعرض النص القديم كنص منظّم بلا روابط هامش.");
  if (!name.quickAnswer) out.push("لا توجد إجابة موجزة.");
  if (!name.lastReviewedAt) out.push("تاريخ آخر مراجعة غير محدد.");
  const orphan = name.marginLinks.filter((l) => l.sectionId && !name.sections.some((s) => s.anchor === l.sectionId));
  if (orphan.length) out.push(`${orphan.length} من روابط الهامش تشير إلى قسم غير موجود.`);
  return out;
}

function cuesFrom(links: EditorialLink[]): MediaCue[] {
  return links.flatMap((l) =>
    l.target.kind === "audio" || l.target.kind === "video"
      ? [{ sectionId: l.sectionId, kind: l.target.kind, slug: l.target.ref.slug, title: l.target.ref.title, href: linkHref(l), startSeconds: l.startSeconds }]
      : []);
}

export default async function NamePage(props: Props) {
  const { slug } = await props.params;
  const preview = (await draftMode()).isEnabled;
  const name = await getName(slug, { preview });
  if (!name) notFound();

  const all = await listNames({ preview });
  const idx = all.findIndex((n) => n.slug === name.slug);
  const prev = idx > 0 ? all[idx - 1] : null;
  const next = idx >= 0 && idx < all.length - 1 ? all[idx + 1] : null;

  const url = `${SITE_URL}/asma-allah/${name.slug}`;
  const crumbs = [
    { name: "الرئيسية", url: SITE_URL },
    { name: "أسماء الله الحسنى", url: `${SITE_URL}/asma-allah` },
    { name: name.arabic, url },
  ];
  const bySection = groupBySection(name.marginLinks);
  const loose = name.marginLinks.filter((l) => !l.sectionId || !name.sections.some((s) => s.anchor === l.sectionId));
  const sections = name.sections.filter((s) => s.heading || !blocksAreEmpty(s.body));
  const dateModified = name.lastReviewedAt ?? name.updatedAt;
  const hasBody = sections.length > 0 || Boolean(name.legacyBody);

  const graph = [
    webPageNode({ url, name: name.arabic, description: name.quickAnswer, dateModified, aboutId: `${url}#term` }),
    nameTermNode(url, name.arabic, name.transliteration, name.quickAnswer),
    breadcrumbNode(url, crumbs),
    ...(hasBody ? [articleNode({ url, headline: name.arabic, description: name.quickAnswer, dateModified, datePublished: name.publishedAt, aboutId: `${url}#term` })] : []),
  ];

  return (
    <>
      {!preview && <PageJsonLd graph={graph} />}
      <article className="r-reader" aria-labelledby="name-title">
        <ReaderShell
          originPath={`/asma-allah/${name.slug}`}
          originTitle={name.arabic}
          cues={cuesFrom(name.marginLinks)}
          header={<>
        <div className="r-row r-head-row">
          <header className="r-name-hero">
            <nav aria-label="مسار التصفح" className="r-citation">
              <ol style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <li><Link href="/">الرئيسية</Link> /</li>
                <li><Link href="/asma-allah">أسماء الله الحسنى</Link></li>
              </ol>
            </nav>
            <h1 id="name-title" className="r-name-arabic">{name.arabic}</h1>
            <div className="r-name-meta">
              {name.transliteration && <span className="r-ltr" lang="en">{name.transliteration}</span>}
              {name.lastReviewedAt && <span>آخر مراجعة: <time dateTime={name.lastReviewedAt} className="r-iso">{formatDate(name.lastReviewedAt)}</time></span>}
              <SaveToggle kind="name" path={`/asma-allah/${name.slug}`} />
            </div>
          </header>
          <aside className="r-margin" aria-label="مراجع عامة">
            {loose.map((l, i) => <MarginNote key={i} link={l} />)}
          </aside>
        </div>

        {preview && <div className="r-row"><EditorPanel items={missing(name)} /></div>}

          </>}
        >
          {name.quickAnswer && (
            <div className="r-row">
              <section className="r-quick" aria-label="إجابة موجزة" id="answer"><p>{name.quickAnswer}</p></section>
              <div className="r-margin" aria-hidden="true" />
            </div>
          )}

          {sections.map((s) => {
            const refs = bySection.get(s.anchor) ?? [];
            return (
              <div className="r-row" key={s.anchor}>
                <section className="r-section" id={s.anchor} data-section={s.anchor} aria-labelledby={s.heading ? `${s.anchor}-t` : undefined}>
                  {s.heading && (
                    <h2 className="r-h2 r-section-heading" id={`${s.anchor}-h`} data-title={s.heading}>
                      <span id={`${s.anchor}-t`}>{s.heading}</span>
                      <a className="r-section-anchor" href={`#${s.anchor}`} aria-label={`رابط ثابت إلى: ${s.heading}`}>#</a>
                    </h2>
                  )}
                  <div className="r-section-body r-reading"><RichBlocks blocks={s.body} idPrefix={s.anchor} /></div>
                  {refs.length > 0 && (
                    <details className="r-inline-refs">
                      <summary>مراجع هذا القسم ({formatCount(refs.length)})</summary>
                      <ul>
                        {refs.map((l, i) => (
                          <li key={i}>
                            <a href={linkHref(l)} data-ref-kind={l.target.kind} data-ref-slug={l.target.ref.slug} data-ref-section={s.anchor} data-ref-start={l.startSeconds ?? undefined}>
                              <span className="r-chip r-chip--brass">{RELATION_LABEL[l.relationType]}</span>
                              <span>{l.label ?? targetTitle(l.target)}</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </section>
                <aside className="r-margin" aria-label={s.heading ? `مراجع: ${s.heading}` : "مراجع القسم"}>
                  {refs.map((l, i) => <MarginNote key={i} link={l} section={s.anchor} />)}
                </aside>
              </div>
            );
          })}

          {sections.length === 0 && name.legacyBody && (
            <div className="r-row">
              <section className="r-reading" aria-label="الشرح"><LegacyText html={name.legacyBody} /></section>
              <div className="r-margin" aria-hidden="true" />
            </div>
          )}

          {name.faqs.length > 0 && (
            <div className="r-row">
              <section id="questions" aria-labelledby="questions-h" style={{ marginBlockStart: "2.5rem" }}>
                <h2 id="questions-h" className="r-h2">أسئلة</h2>
                {name.faqs.map((f, i) => (
                  <details key={i} id={`q-${i + 1}`} style={{ borderBlockEnd: "1px solid var(--rule)" }}>
                    <summary style={{ minBlockSize: "3rem", display: "flex", alignItems: "center", fontWeight: 600, cursor: "pointer" }}>{f.question}</summary>
                    <p className="r-reading" style={{ paddingBlockEnd: "1rem" }}>{f.answer}</p>
                  </details>
                ))}
              </section>
              <div className="r-margin" aria-hidden="true" />
            </div>
          )}

          {name.legacySources.length > 0 && (
            <div className="r-row">
              <section id="sources" aria-labelledby="sources-h" style={{ marginBlockStart: "2.5rem" }}>
                <h2 id="sources-h" className="r-h2">المصادر</h2>
                <ol className="r-citation" style={{ listStyle: "arabic-indic", paddingInlineStart: "1.5rem", display: "grid", gap: "0.5rem" }}>
                  {name.legacySources.map((s, i) => (
                    <li key={i} id={`source-${i + 1}`}>
                      {s.url ? <a className="r-link" href={s.url} rel="noopener noreferrer nofollow">{s.label}</a> : s.label}
                      {s.reference && <span> — <span className="r-iso">{s.reference}</span></span>}
                    </li>
                  ))}
                </ol>
              </section>
              <div className="r-margin" aria-hidden="true" />
            </div>
          )}

          {name.nextStep && (
            <div className="r-row">
              <section aria-labelledby="next-h" style={{ marginBlockStart: "3rem" }}>
                <h2 id="next-h" className="r-eyebrow">الخطوة التالية</h2>
                <Link href={linkHref(name.nextStep)} className="r-list-link" style={{ borderBlock: "1px solid var(--rule)" }}>
                  <span className="r-list-title">{name.nextStep.label ?? targetTitle(name.nextStep.target)}</span>
                </Link>
              </section>
              <div className="r-margin" aria-hidden="true" />
            </div>
          )}
        </ReaderShell>

        {(prev || next) && (
          <nav className="r-narrow" aria-label="التنقل بين الأسماء" style={{ display: "flex", justifyContent: "space-between", gap: "1rem", marginBlockStart: "3rem" }}>
            {prev ? <Link className="r-button r-button--quiet" href={`/asma-allah/${prev.slug}`} rel="prev">السابق: {prev.arabic}</Link> : <span />}
            {next ? <Link className="r-button r-button--quiet" href={`/asma-allah/${next.slug}`} rel="next">التالي: {next.arabic}</Link> : <span />}
          </nav>
        )}
      </article>
    </>
  );
}
