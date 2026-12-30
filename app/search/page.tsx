import type { Metadata } from "next";
import { searchArticles } from "@/lib/api";
import { getSiteUrl } from "@/lib/seo/site";
import { JsonLd } from "@/lib/seo/schema/core";
import { buildItemList } from "@/lib/seo/schema/item-list";
import Link from "next/link";
import { findPassagesOverlapping, listSurahMeta, searchContent, type SearchHit } from "@/lib/content/queries";
import { parseQuranRef, quranRefLabel } from "@/lib/quran/reference";
import { passageCitation } from "@/lib/reader/links";
import ArticleCard from "@/components/blog/ArticleCard";
import Pagination from "@/components/ui/Pagination";
import StaticSearch from "@/components/search/StaticSearch";

const SITE_URL = getSiteUrl();
/** The static copy has no server: it searches a ready-made index in the browser. */
const STATIC = process.env.STATIC_SITE === "1";

interface Props {
  searchParams: Promise<{
    q?: string;
    page?: string;
  }>;
}

function normalizeQuery(value: string | undefined): string {
  return (value ?? "").trim().slice(0, 120);
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const query = STATIC ? "" : normalizeQuery((await props.searchParams).q);
  const title = query ? `Search results for "${query}"` : "Search";
  return {
    title,
    description: query
      ? `Search results for ${query} on Islam 24.`
      : "Search Islam 24 articles and educational resources.",
    alternates: {
      canonical: query
        ? `${SITE_URL}/search?q=${encodeURIComponent(query)}`
        : `${SITE_URL}/search`,
    },
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage(props: Props) {
  if (STATIC) {
    return (
      <section className="site-page py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-6">
          <h1 className="site-title text-center text-3xl font-extrabold sm:text-4xl">البحث في إسلام 24</h1>
          <StaticSearch />
        </div>
      </section>
    );
  }
  const searchParams = await props.searchParams;
  const query = normalizeQuery(searchParams.q);
  const page = Math.max(1, Number(searchParams.page) || 1);
  const pageSize = 12;
  const ref = query ? parseQuranRef(query) : null;
  const response = query && !ref
    ? await searchArticles({ query, page, pageSize })
    : null;
  // Names, Qur'an passages, recordings and videos: first page only, and never allowed to break article search.
  const [others, overlapping, surahs] = await Promise.all([
    query && !ref && page === 1
      ? searchContent(query, ["name", "passage", "audio", "video"]).catch(() => null)
      : Promise.resolve(null),
    ref ? findPassagesOverlapping(ref).catch(() => null) : Promise.resolve(null),
    ref ? listSurahMeta().catch(() => null) : Promise.resolve(null),
  ]);
  const OTHER_LABELS: { key: SearchHit["kind"]; label: string }[] = [
    { key: "name", label: "أسماء الله" },
    { key: "passage", label: "المقاطع القرآنية" },
    { key: "audio", label: "التسجيلات" },
    { key: "video", label: "الفيديو" },
  ];
  const otherGroups = OTHER_LABELS.map((g) => ({ ...g, hits: (others?.hits ?? []).filter((h) => h.kind === g.key) })).filter((g) => g.hits.length);

  const articles = response?.data ?? [];
  const pagination = response?.meta.pagination;
  const extraParams = new URLSearchParams();
  if (query) extraParams.set("q", query);

  const itemList = buildItemList(
    articles.map((article) => ({
      url: `${SITE_URL}/article/${article.slug}`,
      name: article.title,
    })),
    ((pagination?.page ?? page) - 1) * (pagination?.pageSize ?? pageSize) + 1,
  );

  return (
    <>
      {query && articles.length > 0 && <JsonLd graph={[itemList]} />}
      <section className="site-page py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h1 className="site-title text-3xl font-extrabold sm:text-4xl">
              البحث في إسلام 24
            </h1>
            <form action="/search" method="get" role="search" className="mt-8 flex gap-2">
              <label htmlFor="search-page-query" className="sr-only">
                اكتب كلمة البحث
              </label>
              <input
                id="search-page-query"
                name="q"
                type="search"
                dir="rtl"
                defaultValue={query}
                placeholder="ابحث عن مقال، دعاء، حكم، أو موضوع"
                className="site-input min-w-0 flex-1 rounded-lg border px-4 py-3 text-sm outline-none transition"
              />
              <button
                type="submit"
                className="site-primary-button inline-flex items-center justify-center rounded-lg px-5 py-3 text-sm font-bold transition"
              >
                بحث
              </button>
            </form>
          </div>

          {ref && (
            <section className="r-inline mx-auto mt-10 max-w-2xl" aria-labelledby="ref-h" aria-live="polite">
              <h2 id="ref-h" className="r-h3">الموضع {quranRefLabel(ref)}</h2>
              {overlapping && overlapping.length > 0 ? (
                <ul className="r-list">
                  {overlapping.map((p) => (
                    <li key={p.slug}>
                      <Link className="r-list-link" href={`/quran/${p.slug}`}>
                        <span className="r-list-meta">{passageCitation(p, surahs?.get(p.surah)?.name)}</span>
                        {p.heading && <span className="r-list-title">{p.heading}</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="r-empty">لا يوجد في الموقع مقطع مختار يشمل هذا الموضع.</p>
              )}
            </section>
          )}

          {otherGroups.length > 0 && (
            <div className="r-inline mx-auto mt-10 max-w-2xl" aria-live="polite">
              {otherGroups.map((g) => (
                <section key={g.key} aria-labelledby={`g-${g.key}`} style={{ marginBlockEnd: "1.5rem" }}>
                  <h2 id={`g-${g.key}`} className="r-h3">{g.label}</h2>
                  <ul className="r-list">
                    {g.hits.map((h) => (
                      <li key={h.href}>
                        <Link className="r-list-link" href={h.href}>
                          <span className="r-list-title">{h.title}</span>
                          {h.meta && <span className="r-muted" style={{ display: "block" }}>{h.meta}</span>}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}

          {query && !ref ? (
            <div className="mt-12">
              <p className="site-muted mb-8 text-center text-sm">
                {pagination?.total
                  ? `${pagination.total} نتيجة بحث عن "${query}"`
                  : `لا توجد نتائج مطابقة لـ "${query}"`}
              </p>

              {articles.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                    {articles.map((article) => (
                      <ArticleCard key={article.id} article={article} />
                    ))}
                  </div>
                  {pagination && (
                    <Pagination
                      currentPage={pagination.page}
                      pageCount={pagination.pageCount}
                      basePath="/search"
                      extraParams={extraParams}
                    />
                  )}
                </>
              ) : (
                <div className="site-empty mx-auto max-w-xl rounded-lg border border-dashed p-8 text-center">
                  <h2 className="site-title text-lg font-bold">لا توجد نتائج</h2>
                  <p className="site-muted mt-2 text-sm leading-[2]">
                    جرّب كلمة أقصر أو ابحث باسم تصنيف مثل القرآن، الحديث، الأذكار، أو الصحة النفسية.
                  </p>
                </div>
              )}
            </div>
          ) : !ref ? (
            <div className="site-empty mx-auto mt-12 max-w-xl rounded-lg border p-8 text-center">
              <h2 className="site-title text-lg font-bold">ابدأ البحث</h2>
              <p className="site-muted mt-2 text-sm leading-[2]">
                اكتب كلمة أو موضوعاً للبحث في مقالات إسلام 24، أو موضعًا قرآنيًا مثل ٢:٢٥٥.
              </p>
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}
