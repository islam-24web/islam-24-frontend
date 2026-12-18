import type { Metadata } from "next";
import Link from "next/link";
import { findPassagesOverlapping, listSurahMeta, searchContent, type SearchHit, type SearchKind } from "@/lib/content/queries";
import { parseQuranRef, quranRefLabel } from "@/lib/quran/reference";
import { passageCitation } from "@/lib/reader/links";
import { getSiteUrl } from "@/lib/seo/site";
import Breadcrumb from "@/components/reader/Breadcrumb";

const KINDS: { key: SearchKind; label: string }[] = [
  { key: "name", label: "الأسماء" },
  { key: "passage", label: "المقاطع القرآنية" },
  { key: "article", label: "المقالات" },
  { key: "audio", label: "التسجيلات" },
  { key: "video", label: "الفيديو" },
];

interface Props { searchParams: Promise<{ q?: string; type?: string | string[] }> }

function readQuery(v: string | undefined) { return (v ?? "").trim().slice(0, 80); }
function readKinds(v: string | string[] | undefined): SearchKind[] {
  const list = (Array.isArray(v) ? v : v ? [v] : []).filter((k): k is SearchKind => KINDS.some((x) => x.key === k));
  return list.length ? list : KINDS.map((k) => k.key);
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const q = readQuery((await props.searchParams).q);
  return {
    title: q ? `بحث: ${q}` : "البحث",
    alternates: { canonical: `${getSiteUrl()}/search` },
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage(props: Props) {
  const sp = await props.searchParams;
  const q = readQuery(sp.q);
  const kinds = readKinds(sp.type);
  const ref = q ? parseQuranRef(q) : null;
  const [result, overlapping, surahs] = await Promise.all([
    q && !ref ? searchContent(q, kinds) : Promise.resolve(null),
    ref ? findPassagesOverlapping(ref) : Promise.resolve(null),
    ref ? listSurahMeta() : Promise.resolve(null),
  ]);
  const groups = KINDS.map((k) => ({ ...k, hits: (result?.hits ?? []).filter((h) => h.kind === k.key) })).filter((g) => g.hits.length);
  const failedLabels = (result?.failed ?? []).map((k) => KINDS.find((x) => x.key === k)?.label).filter(Boolean);

  return (
    <div className="r-container r-narrow" style={{ paddingBlock: "2.5rem 4rem" }}>
      <Breadcrumb items={[{ href: "/", label: "الرئيسية" }]} />
      <h1 className="r-h1">البحث</h1>
      <form action="/search" method="get" role="search" style={{ marginBlock: "1.5rem 2rem" }}>
        <label htmlFor="q" className="r-citation" style={{ display: "block", marginBlockEnd: "0.5rem" }}>
          ابحث باسم أو كلمة، أو اكتب موضعًا مثل ٢:٢٥٥. التشكيل اختياري.
        </label>
        <div className="r-search-field">
          <input id="q" name="q" type="search" defaultValue={q} autoComplete="off" maxLength={80} enterKeyHint="search" />
          <button type="submit" className="r-button">ابحث</button>
        </div>
        <fieldset style={{ border: 0, padding: 0, marginBlockStart: "0.75rem", display: "flex", gap: "0.25rem 1rem", flexWrap: "wrap" }}>
          <legend className="r-citation" style={{ marginBlockEnd: "0.25rem" }}>البحث في</legend>
          {KINDS.map((k) => (
            <label key={k.key} style={{ display: "inline-flex", gap: "0.375rem", alignItems: "center", minBlockSize: "2.75rem" }}>
              <input type="checkbox" name="type" value={k.key} defaultChecked={kinds.includes(k.key)} /> {k.label}
            </label>
          ))}
        </fieldset>
      </form>

      {ref && (
        <section aria-labelledby="ref-h" aria-live="polite">
          <h2 id="ref-h" className="r-h3">الموضع {quranRefLabel(ref)}</h2>
          {overlapping === null ? (
            <p className="r-empty" role="status">تعذّر الوصول إلى المحتوى الآن. حاول بعد قليل.</p>
          ) : overlapping.length ? (
            <ul className="r-list">
              {overlapping.map((p) => (
                <li key={p.slug}><Link className="r-list-link" href={`/quran/${p.slug}`}>
                  <span className="r-list-meta">{passageCitation(p, surahs?.get(p.surah)?.name)}</span>
                  {p.heading && <span className="r-list-title">{p.heading}</span>}
                </Link></li>
              ))}
            </ul>
          ) : (
            <p className="r-empty">لا يوجد في الموقع مقطع مختار يشمل هذا الموضع. المقاطع هنا مجموعة مختارة وليست حصرًا.</p>
          )}
        </section>
      )}

      {result && (
        <div aria-live="polite">
          {failedLabels.length > 0 && <p className="r-empty" role="status">تعذّر البحث الآن في: {failedLabels.join("، ")}.</p>}
          {groups.length === 0 && failedLabels.length === 0 && <p className="r-empty" role="status">لا نتائج لـ «<bdi>{q}</bdi>». جرّب كلمة أقصر أو بلا تشكيل.</p>}
          {groups.map((g) => (
            <section key={g.key} aria-labelledby={`g-${g.key}`} style={{ marginBlockEnd: "2rem" }}>
              <h2 id={`g-${g.key}`} className="r-h3">{g.label}</h2>
              <ul className="r-list">{g.hits.map((h: SearchHit) => (
                <li key={h.href}><Link className="r-list-link" href={h.href}>
                  <span className="r-list-title">{h.title}</span>
                  {h.meta && <span className="r-muted r-ltr" style={{ display: "block" }}>{h.meta}</span>}
                </Link></li>
              ))}</ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
