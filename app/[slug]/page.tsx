import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPageBySlug, getPages, getStrapiMediaUrl } from "@/lib/api";
import type { Page } from "@/types/strapi";
import BlockRenderer from "@/components/blocks/BlockRenderer";
import { DEFAULT_OG_IMAGE, getSiteUrl } from "@/lib/seo/site";
import { PageJsonLd } from "@/lib/seo/schema/page-graph";
import { cmsSchemaNodes } from "@/lib/seo/schema/cms";
import { buildBreadcrumb } from "@/lib/seo/schema/breadcrumb";

const SITE_URL = getSiteUrl();

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  try {
    const pages = await getPages();
    return pages
      .filter((p) => p.slug !== "home")
      .map((page) => ({ slug: page.slug }));
  } catch {
    return [];
  }
}

// Pages without an editor-written meta description fall back to the opening
// text of their first text block, so they never ship without one.
function deriveDescription(page: Page): string | undefined {
  const text = page.content
    ?.map((b) => (b.__component === "blocks.text-block" ? b.content : ""))
    .join(" ")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#*_>`\[\]()!-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return `${page.title} | إسلام 24`;
  return text.length > 155 ? `${text.slice(0, 152).replace(/\s+\S*$/, "")}…` : text;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const page = await getPageBySlug(params.slug);
  if (!page) return { title: "Page Not Found" };

  const seo = page.seo;
  const ogImage = seo?.og_image?.url;

  const canonical = `${SITE_URL}/${params.slug}`;
  const description = seo?.meta_description || deriveDescription(page);
  return {
    title: seo?.meta_title || page.title,
    description,
    alternates: { canonical },
    robots: seo?.no_index ? { index: false, follow: false } : undefined,
    openGraph: {
      title: seo?.meta_title || page.title,
      description,
      url: canonical,
      type: "website",
      images: [ogImage ? { url: getStrapiMediaUrl(ogImage) } : { url: DEFAULT_OG_IMAGE.url, width: DEFAULT_OG_IMAGE.width, height: DEFAULT_OG_IMAGE.height }],
    },
  };
}

export default async function DynamicPage(props: Props) {
  const params = await props.params;
  const page = await getPageBySlug(params.slug);
  if (!page) notFound();

  return (
    <>
      <PageJsonLd
        graph={[
          {
            "@type": params.slug === "about" ? "AboutPage" : params.slug === "contact" ? "ContactPage" : "WebPage",
            "@id": `${SITE_URL}/${params.slug}#webpage`,
            url: `${SITE_URL}/${params.slug}`,
            name: page.title,
            inLanguage: "ar",
            isPartOf: { "@id": `${SITE_URL}#website` },
            publisher: { "@id": `${SITE_URL}#organization` },
          },
          buildBreadcrumb([
            { name: "الرئيسية", url: SITE_URL },
            { name: page.title, url: `${SITE_URL}/${params.slug}` },
          ]),
          ...cmsSchemaNodes(page.seo?.structured_data),
        ]}
      />
      {page.content && page.content.length > 0 ? (
        <>
          {/* Content blocks carry no h1 of their own unless a hero block is used. */}
          {!page.content.some((b) => b.__component === "blocks.hero") && (
            <h1 className="sr-only">{page.title}</h1>
          )}
          <BlockRenderer blocks={page.content} />
        </>
      ) : (
        <section className="py-24">
          <div className="mx-auto max-w-3xl px-6 text-center">
            <h1 className="text-4xl font-bold tracking-tight text-gray-900">{page.title}</h1>
          </div>
        </section>
      )}
    </>
  );
}
