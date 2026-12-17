/**
 * Static fallback Next serves when an on-demand render of a prerendered route
 * (e.g. a Name page not cached yet) fails during a CMS outage. App routes use
 * app/error.tsx; this file only replaces the built-in English "500" page.
 * No CMS, no scripts, no error details.
 */
import Head from "next/head";

export default function ServerError() {
  return (
    <main style={{ fontFamily: "system-ui, sans-serif", padding: "3rem 1.5rem", maxWidth: "36rem", margin: "0 auto", lineHeight: 1.8, color: "#1d1f1c", background: "#f7f2e8", minHeight: "100vh" }}>
      <Head>
        <title>تعذّر عرض الصفحة الآن | إسلام 24</title>
        <meta name="robots" content="noindex" />
      </Head>
      <h1 style={{ fontSize: "1.5rem" }}>تعذّر عرض الصفحة الآن</h1>
      <p>المحتوى غير متاح مؤقتًا. حاول مرة أخرى بعد قليل.</p>
      {/* Plain link on purpose: a full reload is the right recovery from a failed render. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <p><a href="/" style={{ color: "#1f5a43" }}>الصفحة الرئيسية</a></p>
    </main>
  );
}
