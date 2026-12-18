/** Shown only in Draft Mode (owner preview): what is missing before approval. */
export default function EditorPanel({ items }: { items: string[] }) {
  return (
    <aside className="r-editor-panel" aria-label="ملاحظات للمحرر (معاينة خاصة)" style={{ marginBlock: "1rem" }}>
      <p style={{ fontWeight: 700 }}>معاينة خاصة — لا يراها القرّاء</p>
      {items.length ? <ul>{items.map((t, i) => <li key={i}>{t}</li>)}</ul> : <p>لا توجد متطلبات ناقصة.</p>}
      <p style={{ marginBlockStart: "0.75rem" }}>{/* eslint-disable-next-line @next/next/no-html-link-for-pages -- API route, must not be prefetched */}
        <a className="r-link" href="/api/preview/exit">إنهاء المعاينة</a></p>
    </aside>
  );
}
