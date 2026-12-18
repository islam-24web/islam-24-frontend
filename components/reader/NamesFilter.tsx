"use client";
import { useEffect, useRef, useState } from "react";
import { normalizeArabic } from "@/lib/arabic/normalize";
import { toArabicDigits } from "@/lib/quran/reference";

/** Progressive enhancement: the full list is server-rendered; this only hides items. */
export default function NamesFilter({ count }: { count: number }) {
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(count);
  const ready = useRef(false);
  useEffect(() => {
    ready.current = true;
    const grid = document.getElementById("names-grid");
    if (!grid) return;
    const nq = normalizeArabic(q);
    const lq = q.trim().toLowerCase();
    let n = 0;
    grid.querySelectorAll<HTMLLIElement>("li[data-k]").forEach((li) => {
      const k = li.dataset.k ?? "";
      const hit = !q.trim() || (nq && k.includes(nq)) || (lq && k.includes(lq));
      li.hidden = !hit;
      if (hit) n++;
    });
    setShown(n);
  }, [q]);
  return (
    <div style={{ marginBlock: "1.5rem 2rem", maxInlineSize: "28rem" }}>
      <label htmlFor="nf" className="r-citation" style={{ display: "block", marginBlockEnd: "0.5rem" }}>تصفية الأسماء</label>
      <div className="r-search-field"><input id="nf" type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" maxLength={40} /></div>
      <p className="r-citation" role="status" aria-live="polite" style={{ marginBlockStart: "0.5rem", minBlockSize: "1.5em" }}>
        {q.trim() ? (shown ? `${toArabicDigits(shown)} من ${toArabicDigits(count)}` : "لا يوجد اسم مطابق.") : ""}
      </p>
    </div>
  );
}
