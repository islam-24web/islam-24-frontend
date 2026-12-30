import type { Metadata } from "next";
import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import { getArticles, getCategories } from "@/lib/api";
import { DEFAULT_OG_IMAGE, getSiteUrl } from "@/lib/seo/site";
import { JsonLd } from "@/lib/seo/schema/core";
import { buildItemList } from "@/lib/seo/schema/item-list";
import ArticleCard from "@/components/blog/ArticleCard";
import Pagination from "@/components/ui/Pagination";

const SITE_URL = getSiteUrl();
const DEFAULT_OG = { url: DEFAULT_OG_IMAGE.url, width: DEFAULT_OG_IMAGE.width, height: DEFAULT_OG_IMAGE.height };

interface Props {
  searchParams: Promise<{ page?: string; category?: string }>;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const searchParams = await props.searchParams;
  const category = searchParams.category;
  // A filtered listing duplicates the category page, so it points there.
  // Plain pagination (page > 1) keeps its own canonical so it stays indexable.
  const page = Number(searchParams.page);
  const canonical = category
    ? `${SITE_URL}/category/${encodeURIComponent(category)}${page > 1 ? `?page=${page}` : ""}`
    : page > 1
      ? `${SITE_URL}/blog?page=${page}`
      : `${SITE_URL}/blog`;
  const title = page > 1 ? `جميع المقالات — صفحة ${page}` : "جميع المقالات";
  const description =
    "أحدث مقالات إسلام 24 في القرآن والحديث والفقه والسيرة والأدعية والأذكار والصحة النفسية وعلاج الإدمان، بمصادر موثوقة من الكتاب والسنة.";
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { type: "website", url: canonical, title, description, images: [DEFAULT_OG] },
  };
}

export default async function BlogPage(props: Props) {
  const searchParams = await props.searchParams;
  if (searchParams.page === "1") {
    permanentRedirect(searchParams.category ? `/blog?category=${encodeURIComponent(searchParams.category)}` : "/blog");
  }
  const currentPage = Number(searchParams.page) || 1;
  const categorySlug = searchParams.category;

  const [{ data: articles, meta }, categories] = await Promise.all([
    getArticles({ page: currentPage, pageSize: 12, categorySlug }),
    getCategories(),
  ]);

  const pagination = meta.pagination;
  const parentCategories = categories.filter((c) => !c.parent);
  const itemList = buildItemList(
    articles.map((article) => ({
      url: `${SITE_URL}/article/${article.slug}`,
      name: article.title,
    })),
    ((pagination?.page ?? currentPage) - 1) * (pagination?.pageSize ?? 12) + 1,
  );

  return (
    <>
      {articles.length > 0 && <JsonLd graph={[itemList]} />}
      <div className="site-page py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-6">
        <div className="mx-auto max-w-2xl text-center mb-12">
          <h1 className="site-title text-4xl font-extrabold sm:text-5xl">المقالات</h1>
          <p className="site-muted mt-4 text-lg leading-[2]">اقرأ أحدث المقالات والموضوعات التعليمية في إسلام 24</p>
        </div>

        {parentCategories.length > 0 && (
          <div className="mb-12 flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/blog"
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                !categorySlug ? "site-primary-button" : "site-chip"
              }`}
            >
              الكل
            </Link>
            {parentCategories.map((cat) => (
              <Link
                key={cat.id}
                href={`/blog?category=${cat.slug}`}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  categorySlug === cat.slug ? "site-primary-button" : "site-chip"
                }`}
              >
                {cat.name}
              </Link>
            ))}
          </div>
        )}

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
                basePath="/blog"
                extraParams={categorySlug ? new URLSearchParams({ category: categorySlug }) : undefined}
              />
            )}
          </>
        ) : (
          <div className="text-center py-16">
            <p className="site-muted text-lg">لا توجد مقالات.</p>
            {categorySlug && (
              <Link href="/blog" className="site-link mt-4 inline-flex text-sm font-semibold hover:underline">
                مسح الفلتر
              </Link>
            )}
          </div>
        )}
      </div>
      </div>
    </>
  );
}
