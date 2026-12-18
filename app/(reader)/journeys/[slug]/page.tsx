import type { Metadata } from "next";
import { draftMode } from "next/headers";
import { notFound } from "next/navigation";
import { getJourney } from "@/lib/content/queries";
import { pageMeta } from "@/lib/seo/meta";
import { getSiteUrl } from "@/lib/seo/site";
import { PageJsonLd } from "@/lib/seo/schema/page-graph";
import { breadcrumbNode, webPageNode } from "@/lib/seo/schema/reading";
import { KIND_LABEL, targetHref, targetTitle } from "@/lib/reader/links";
import { toArabicDigits } from "@/lib/quran/reference";
import { formatTimeServer } from "@/lib/reader/time";
import Breadcrumb from "@/components/reader/Breadcrumb";
import { countPhrase, STEPS } from "@/lib/reader/count";
import EditorPanel from "@/components/reader/EditorPanel";
import SaveToggle from "@/components/reader/SaveToggle";
import { RichBlocks } from "@/components/content/RichBlocks";

export const revalidate = 600;
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug } = await props.params;
  const preview = (await draftMode()).isEnabled;
  const j = await getJourney(slug, { preview });
  if (!j) return { title: "غير موجود", robots: { index: false } };
  return pageMeta({ path: `/journeys/${j.slug}`, title: j.title, description: j.intro, noindex: preview });
}

export default async function JourneyPage(props: Props) {
  const { slug } = await props.params;
  const preview = (await draftMode()).isEnabled;
  const j = await getJourney(slug, { preview });
  // Readers never see an empty journey; the owner may preview the template before its steps exist.
  if (!j || (!preview && j.steps.length === 0)) notFound();
  const url = `${getSiteUrl()}/journeys/${j.slug}`;
  return (
    <>
      <article className="r-container r-narrow" style={{ paddingBlock: "2.5rem 4rem" }}>
        <Breadcrumb items={[{ href: "/", label: "الرئيسية" }, { href: "/journeys", label: "الرحلات" }]} />
        {preview && <EditorPanel items={[!j.approved && "هذه الرحلة لم تُعتمد بعد.", !j.intro && "لا توجد مقدمة.", j.steps.length === 0 && "لا توجد خطوات بعد؛ لن تظهر الرحلة للقرّاء قبل إضافة خطوة واحدة على الأقل."].filter(Boolean) as string[]} />}
        <p className="r-eyebrow">رحلة{j.steps.length > 0 && <> · {countPhrase(j.steps.length, STEPS)}</>}</p>
        <h1 className="r-h1">{j.title}</h1>
        {j.intro && <p className="r-lede">{j.intro}</p>}
        <div style={{ marginBlock: "1rem 2rem" }}><SaveToggle kind="journey" path={`/journeys/${j.slug}`} /></div>
        {j.steps.length > 0 && <ol className="r-journey-steps">
          {j.steps.map((s, i) => (
            <li key={i}>
              <p className="r-list-meta">الخطوة {toArabicDigits(i + 1)} · {KIND_LABEL[s.target.kind]}</p>
              <h2 className="r-h3"><a className="r-link" href={targetHref(s.target, s.targetAnchor, s.startSeconds)}>{s.title ?? targetTitle(s.target)}</a></h2>
              {s.startSeconds ? <p className="r-citation">ابدأ من <span className="r-time">{formatTimeServer(s.startSeconds)}</span></p> : null}
              {s.note && <p>{s.note}</p>}
            </li>
          ))}
        </ol>}
        {j.ending.length > 0 && <div className="r-reading" style={{ marginBlockStart: "2rem" }}><RichBlocks blocks={j.ending} idPrefix="end" /></div>}
      </article>
      {!preview && <PageJsonLd graph={[webPageNode({ url, name: j.title, description: j.intro, dateModified: j.updatedAt, datePublished: j.publishedAt }), breadcrumbNode(url, [{ name: "الرئيسية", url: getSiteUrl() }, { name: "الرحلات", url: `${getSiteUrl()}/journeys` }, { name: j.title, url }])]} />}
    </>
  );
}
