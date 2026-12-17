import type { Metadata } from "next";
import Link from "next/link";
import { getReadingHome, getSectionPresence } from "@/lib/content/queries";
import { KIND_LABEL, linkHref, targetTitle } from "@/lib/reader/links";
import { toArabicDigits } from "@/lib/quran/reference";
import { pageMeta } from "@/lib/seo/meta";
import { getSiteUrl } from "@/lib/seo/site";
import { PageJsonLd } from "@/lib/seo/schema/page-graph";
import { webPageNode } from "@/lib/seo/schema/reading";
import FrameOrnament from "@/components/chrome/FrameOrnament";
import ResumeLine from "@/components/reader/ResumeLine";

export const revalidate = 300;

/** Structural purpose line (owner can replace it with reading-home.intro). */
const PURPOSE = "صفحات لمعرفة الله بأسمائه الحسنى، وبالمقاطع القرآنية التي يُذكر فيها، بالقراءة والاستماع والمشاهدة.";

const FEATURED_APPS = [
  { slug: "sibaq", title: "سباق الفردوس الأعلى", description: "تتبع عباداتك اليومية وأعمال القلوب والأذكار ومدارج السالكين", icon: "🕌" },
  { slug: "saghir-scientist", title: "العالِم الصغير", description: "أنشطة تعليمية تفاعلية للأطفال في الرياضيات والعربية والإنجليزية والعلوم", icon: "🔬" },
  { slug: "sabab", title: "فَأَتْبَعَ سَبَبًا || Follow The Way", description: "مخطط عملي للمهام والأفكار يساعدك على اختيار مسار واحد وإغلاق الحلقات المفتوحة", icon: "◎" },
];

export async function generateMetadata(): Promise<Metadata> {
  const home = await getReadingHome().catch(() => null);
  return pageMeta({ path: "/", title: home?.seo?.title ?? "إسلام 24", description: home?.seo?.description ?? home?.intro ?? PURPOSE });
}

export default async function Home() {
  const [home, presence] = await Promise.all([getReadingHome().catch(() => null), getSectionPresence()]);
  const toc = [
    presence.names && { href: "/asma-allah", title: "أسماء الله الحسنى", desc: "لكل اسم صفحة، مع ما يرتبط به من مقاطع وتسجيلات" },
    presence.quran && { href: "/quran", title: "مقاطع من القرآن", desc: "مقاطع مختارة يُذكر فيها الله تعالى" },
    (presence.audio || presence.videos) && { href: "/media", title: "استمع وشاهد", desc: "تسجيلات ومقاطع بفصول ونص مكتوب" },
    presence.journeys && { href: "/journeys", title: "الرحلات", desc: "مسارات قراءة مرتّبة خطوة خطوة" },
  ].filter(Boolean) as { href: string; title: string; desc: string }[];
  const start = home?.startingPoint ?? null;
  const url = getSiteUrl();

  return (
    <>
      <div className="r-container r-narrow r-home-open">
        <section className="r-frame" aria-labelledby="home-h">
          <FrameOrnament />
          <h1 id="home-h" className="r-home-title">{home?.title ?? "إسلام 24"}</h1>
          <p className="r-home-intro r-lede">{home?.intro ?? PURPOSE}</p>

          {start && (
            <div className="r-start">
              <p className="r-eyebrow">ابدأ من هنا · {KIND_LABEL[start.target.kind]}</p>
              <p className="r-start-title">{start.label ?? targetTitle(start.target)}</p>
              <div className="r-start-actions">
                <Link className="r-button" href={linkHref(start)}>
                  {start.target.kind === "audio" ? "استمع" : start.target.kind === "video" ? "شاهد" : "اقرأ"}
                </Link>
                {home?.journey && <Link className="r-link" href={`/journeys/${home.journey.slug}`}>أو اتبع رحلة: {home.journey.title}</Link>}
              </div>
            </div>
          )}

          <form action="/search" method="get" role="search" style={{ marginBlockStart: "1.75rem" }}>
            <label htmlFor="home-q" className="r-citation" style={{ display: "block", marginBlockEnd: "0.5rem" }}>ابحث باسم، أو اكتب موضعًا مثل ٢:٢٥٥</label>
            <div className="r-search-field">
              <input id="home-q" name="q" type="search" autoComplete="off" maxLength={80} enterKeyHint="search" />
              <button type="submit" className="r-button">ابحث</button>
            </div>
          </form>
        </section>

        <section className="r-frame" aria-labelledby="extras-h">
          <h2 id="extras-h" className="r-eyebrow">مواد إثرائية</h2>
          <ul>
            {FEATURED_APPS.map((app) => (
              <li key={app.slug}>
                <Link href={`/apps/${app.slug}`}>{app.title}</Link>
                <p className="r-citation">{app.description}</p>
              </li>
            ))}
          </ul>
        </section>

        <ResumeLine />

        {toc.length > 0 && (
          <nav aria-labelledby="toc-h" style={{ marginBlockStart: "3rem" }}>
            <h2 id="toc-h" className="r-eyebrow" style={{ marginBlockEnd: "0.75rem" }}>المحتويات</h2>
            <ol className="r-toc">
              {toc.map((t, i) => (
                <li key={t.href}>
                  <Link href={t.href}>
                    <span className="r-toc-num" aria-hidden="true">{toArabicDigits(i + 1)}</span>
                    <span><span className="r-toc-title">{t.title}</span><span className="r-toc-desc">{t.desc}</span></span>
                    <span className="r-toc-arrow" aria-hidden="true">‹</span>
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
        )}

        {home && home.sequence.length > 0 && (
          <section aria-labelledby="seq-h" style={{ marginBlockStart: "3rem" }}>
            <h2 id="seq-h" className="r-eyebrow" style={{ marginBlockEnd: "0.75rem" }}>من اختيار الموقع</h2>
            <ul className="r-list">
              {home.sequence.slice(0, 6).map((l, i) => (
                <li key={i}>
                  <Link className="r-list-link" href={linkHref(l)}>
                    <span className="r-list-meta">{KIND_LABEL[l.target.kind]}</span>
                    <span className="r-list-title">{l.label ?? targetTitle(l.target)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <PageJsonLd graph={[webPageNode({ url, name: home?.title ?? "إسلام 24", description: home?.intro ?? PURPOSE, breadcrumb: false, dateModified: home?.updatedAt })]} />
    </>
  );
}
