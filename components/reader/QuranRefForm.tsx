/** Reference lookup (e.g. ٢:٢٥٥ or 2:255): a plain GET form to /search, works without JS. */
export default function QuranRefForm() {
  return (
    <form action="/search" method="get" role="search" style={{ marginBlockStart: "1.5rem" }}>
      <label htmlFor="ref-q" className="r-citation" style={{ display: "block", marginBlockEnd: "0.5rem" }}>انتقل إلى موضع (سورة:آية)</label>
      <div className="r-search-field">
        <input id="ref-q" name="q" inputMode="text" dir="ltr" placeholder="2:255" autoComplete="off" maxLength={20} />
        <button type="submit" className="r-button r-button--quiet">انتقل</button>
      </div>
    </form>
  );
}
