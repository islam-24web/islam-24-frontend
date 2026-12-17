"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { eraseAll, getResume, isOptedIn, listSaved, storageAvailable, toggleSaved, type ResumePoint, type SavedItem } from "@/lib/reader/storage";

const KIND: Record<SavedItem["kind"], string> = { name: "اسم", passage: "مقطع قرآني", article: "مقالة", audio: "تسجيل", video: "فيديو", journey: "رحلة" };

/** Titles are not stored (only paths), so nothing personal leaves the page. */
export default function SavedList() {
  const [state, setState] = useState<"loading" | "blocked" | "off" | "on">("loading");
  const [items, setItems] = useState<SavedItem[]>([]);
  const [resume, setResume] = useState<ResumePoint | null>(null);
  const [confirming, setConfirming] = useState(false);

  const refresh = () => {
    if (!storageAvailable()) return setState("blocked");
    if (!isOptedIn()) return setState("off");
    setItems(listSaved()); setResume(getResume()); setState("on");
  };
  useEffect(refresh, []);

  if (state === "loading") return null;
  if (state === "blocked") return <p className="r-empty" role="status">التخزين المحلي غير متاح في هذا المتصفح (قد يكون في وضع التصفح الخاص)، لذلك لا يمكن الحفظ. القراءة تعمل كالمعتاد.</p>;
  if (state === "off") return <p className="r-empty">لم تفعّل الحفظ بعد. استخدم زر «احفظ» في أي صفحة؛ سيُطلب منك الموافقة أولًا.</p>;

  return (
    <div style={{ marginBlockStart: "2rem" }}>
      {resume && (
        <p className="r-resume" style={{ marginBlockEnd: "1.5rem" }}>
          آخر موضع: <Link className="r-link" href={`${resume.path}${resume.anchor ? `#${resume.anchor}` : ""}`}><bdi dir="ltr">{decodeURI(resume.path)}</bdi></Link>
        </p>
      )}
      {items.length === 0 ? <p className="r-empty">لا توجد عناصر محفوظة.</p> : (
        <ul className="r-list">
          {items.map((it) => (
            <li key={it.path} style={{ display: "flex", gap: "1rem", alignItems: "center", justifyContent: "space-between" }}>
              <Link className="r-list-link" href={it.path} style={{ flex: 1 }}>
                <span className="r-list-meta">{KIND[it.kind]}</span>
                <span className="r-list-title"><bdi dir="ltr">{decodeURI(it.path)}</bdi></span>
              </Link>
              <button type="button" className="r-button r-button--quiet" onClick={() => { toggleSaved(it); refresh(); }}>إزالة</button>
            </li>
          ))}
        </ul>
      )}
      <div style={{ marginBlockStart: "2.5rem", borderBlockStart: "1px solid var(--rule)", paddingBlockStart: "1.5rem" }}>
        {confirming ? (
          <p role="alertdialog" aria-label="تأكيد المسح" style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
            سيُمسح كل ما حُفظ على هذا الجهاز ويُلغى الحفظ. لا يمكن التراجع.
            <button type="button" className="r-button" onClick={() => { eraseAll(); setConfirming(false); refresh(); }}>امسح الآن</button>
            <button type="button" className="r-button r-button--quiet" onClick={() => setConfirming(false)}>إلغاء</button>
          </p>
        ) : (
          <button type="button" className="r-button r-button--quiet" onClick={() => setConfirming(true)}>امسح كل بيانات الحفظ من هذا الجهاز</button>
        )}
      </div>
    </div>
  );
}
