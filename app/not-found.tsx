import Link from "next/link";

export default function NotFound() {
  return (
    <div className="r-container r-narrow r-state">
      <p className="r-eyebrow">٤٠٤</p>
      <h1 className="r-h1">الصفحة غير موجودة</h1>
      <p className="r-lede">ربما تغيّر الرابط أو لم تُنشر هذه الصفحة بعد.</p>
      <form action="/search" method="get" role="search" style={{ marginBlock: "2rem 1.5rem" }}>
        <label htmlFor="nf-q" className="r-citation" style={{ display: "block", marginBlockEnd: "0.5rem" }}>ابحث في الموقع</label>
        <div className="r-search-field">
          <input id="nf-q" name="q" type="search" autoComplete="off" maxLength={80} />
          <button type="submit" className="r-button">ابحث</button>
        </div>
      </form>
      <Link className="r-link" href="/">الصفحة الرئيسية</Link>
    </div>
  );
}
