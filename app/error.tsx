"use client";
import Link from "next/link";
import { useEffect } from "react";

/**
 * Error boundary. Never prints error.message (it can carry internal URLs or
 * CMS details). A CMS outage reaches here only for pages without a cached
 * copy; pages with a previous render keep serving it via ISR.
 */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error.digest ?? "render error"); }, [error]);
  const cms = error.name === "CmsUnavailableError" || /CMS/.test(error.message);
  return (
    <div className="r-container r-narrow r-state" role="alert">
      <p className="r-eyebrow">تعذّر عرض الصفحة</p>
      <h1 className="r-h1">{cms ? "المحتوى غير متاح مؤقتًا" : "حدث خطأ غير متوقع"}</h1>
      <p className="r-lede">{cms ? "لم نتمكن من الوصول إلى المحتوى الآن. حاول بعد قليل." : "يمكنك إعادة المحاولة أو العودة إلى الصفحة الرئيسية."}</p>
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginBlockStart: "2rem" }}>
        <button type="button" className="r-button" onClick={reset}>أعد المحاولة</button>
        <Link className="r-button r-button--quiet" href="/">الصفحة الرئيسية</Link>
      </div>
      {error.digest && <p className="r-citation" style={{ marginBlockStart: "2rem" }}>رمز المتابعة: <bdi dir="ltr">{error.digest}</bdi></p>}
    </div>
  );
}
