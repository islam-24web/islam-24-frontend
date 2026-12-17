import { Html, Head, Main, NextScript } from "next/document";

/** Only used by the static pages/500 fallback; app routes use app/layout.tsx. */
export default function Document() {
  return (
    <Html lang="ar" dir="rtl">
      <Head />
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
