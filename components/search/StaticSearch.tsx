"use client";
/**
 * Results for the static copy of the site (STATIC_SITE=1): same look as
 * app/search/page.tsx, but it reads /search-index.json in the browser instead
 * of asking the CMS from a server.
 */
import { useEffect, useState } from "react";
import ArticleCard from "@/components/blog/ArticleCard";
import { matchRank, normalizeArabic } from "@/lib/arabic/normalize";
import type { Article } from "@/types/strapi";

type NameEntry = { title: string; href: string; meta: string | null };
type ArticleEntry = { article: Article; text: string };
type Index = { names: NameEntry[]; articles: ArticleEntry[] };
type State = { q: string; found: Index | null; failed: boolean };

export default function StaticSearch() {
  const [{ q, found, failed }, setState] = useState<State>({ q: "", found: null, failed: false });

  useEffect(() => {
    const query = (new URLSearchParams(window.location.search).get("q") ?? "").trim().slice(0, 120);
    const key = normalizeArabic(query);
    if (!key) return;
    let live = true;
    setState({ q: query, found: null, failed: false });
    fetch("/search-index.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((index: Index) => {
        const rank = (n: NameEntry) => Math.max(matchRank(n.title, query), n.meta ? matchRank(n.meta, query) : 0);
        const found = {
          names: index.names.filter((n) => rank(n) > 0).sort((a, b) => rank(b) - rank(a)),
          articles: index.articles.filter((a) => a.text.includes(key)), // already newest first
        };
        if (live) setState({ q: query, found, failed: false });
      })
      .catch(() => live && setState({ q: query, found: null, failed: true }));
    return () => { live = false; };
  }, []);

  const total = found?.articles.length ?? 0;
  return (
    <>
      <form action="/search" method="get" role="search" className="mx-auto mt-8 flex max-w-2xl gap-2">
        <label htmlFor="search-page-query" className="sr-only">اكتب كلمة البحث</label>
        <input key={q} id="search-page-query" name="q" type="search" dir="rtl" defaultValue={q} placeholder="ابحث عن مقال، دعاء، حكم، أو موضوع" className="site-input min-w-0 flex-1 rounded-lg border px-4 py-3 text-sm outline-none transition" />
        <button type="submit" className="site-primary-button inline-flex items-center justify-center rounded-lg px-5 py-3 text-sm font-bold transition">بحث</button>
      </form>
      <div aria-live="polite">
        {found && found.names.length > 0 && (
          <section className="r-inline mx-auto mt-10 max-w-2xl" aria-labelledby="g-name">
            <h2 id="g-name" className="r-h3">أسماء الله</h2>
            <ul className="r-list">
              {found.names.map((n) => (
                <li key={n.href}><a className="r-list-link" href={n.href}>
                  <span className="r-list-title">{n.title}</span>
                  {n.meta && <span className="r-muted" style={{ display: "block" }}>{n.meta}</span>}
                </a></li>
              ))}
            </ul>
          </section>
        )}
        {failed && <p className="site-muted mt-12 text-center text-sm" role="status">تعذّر البحث الآن. حاول بعد قليل.</p>}
        {found && (
          <div className="mt-12">
            <p className="site-muted mb-8 text-center text-sm">{total ? `${total} نتيجة بحث عن "${q}"` : `لا توجد نتائج مطابقة لـ "${q}"`}</p>
            {total ? (
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {found.articles.map(({ article }) => <ArticleCard key={article.id} article={article} />)}
              </div>
            ) : (
              <div className="site-empty mx-auto max-w-xl rounded-lg border border-dashed p-8 text-center">
                <h2 className="site-title text-lg font-bold">لا توجد نتائج</h2>
                <p className="site-muted mt-2 text-sm leading-[2]">جرّب كلمة أقصر أو ابحث باسم تصنيف مثل القرآن، الحديث، الأذكار، أو الصحة النفسية.</p>
              </div>
            )}
          </div>
        )}
        {!q && (
          <div className="site-empty mx-auto mt-12 max-w-xl rounded-lg border p-8 text-center">
            <h2 className="site-title text-lg font-bold">ابدأ البحث</h2>
            <p className="site-muted mt-2 text-sm leading-[2]">اكتب كلمة أو موضوعاً للبحث في مقالات إسلام 24.</p>
          </div>
        )}
      </div>
    </>
  );
}
