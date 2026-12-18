"use client";

/** Last-resort boundary (root layout failed). Plain HTML, no CMS, no details. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="ar" dir="rtl">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "3rem 1.5rem", maxWidth: "36rem", margin: "0 auto", lineHeight: 1.8 }}>
        <h1>تعذّر عرض الموقع الآن</h1>
        <p>حاول مرة أخرى بعد قليل.</p>
        <button type="button" onClick={reset} style={{ minHeight: "2.75rem", padding: "0 1.25rem" }}>أعد المحاولة</button>
      </body>
    </html>
  );
}
