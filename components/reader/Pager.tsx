import Link from "next/link";
import { toArabicDigits } from "@/lib/quran/reference";

/** Bounded, crawlable pagination (real links, no infinite feed). */
export default function Pager({ base, page, pageCount }: { base: string; page: number; pageCount: number }) {
  if (pageCount <= 1) return null;
  const href = (p: number) => (p === 1 ? base : `${base}?page=${p}`);
  return (
    <nav aria-label="الصفحات" style={{ display: "flex", gap: "0.75rem", alignItems: "center", marginBlockStart: "2.5rem" }}>
      {page > 1 && <Link className="r-button r-button--quiet" rel="prev" href={href(page - 1)}>السابق</Link>}
      <span className="r-citation">صفحة {toArabicDigits(page)} من {toArabicDigits(pageCount)}</span>
      {page < pageCount && <Link className="r-button r-button--quiet" rel="next" href={href(page + 1)}>التالي</Link>}
    </nav>
  );
}
