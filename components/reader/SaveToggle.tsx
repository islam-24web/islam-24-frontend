"use client";
import { useEffect, useState } from "react";
import { isOptedIn, isSaved, optIn, storageAvailable, toggleSaved, type SavedKind } from "@/lib/reader/storage";

/** Device-only save; asks for opt-in on first use; hidden when storage is blocked. */
export default function SaveToggle({ kind, path }: { kind: SavedKind; path: string }) {
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState(false);
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!storageAvailable()) return;
    setSaved(isSaved(path));
    setReady(true);
  }, [path]);
  if (!ready) return null;
  if (asking) {
    return (
      <span role="group" aria-label="تفعيل الحفظ على هذا الجهاز" style={{ display: "inline-flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
        <span className="r-citation">يُحفظ الرابط وموضع القراءة على هذا الجهاز فقط.</span>
        <button type="button" className="r-chip" style={{ minBlockSize: "2.75rem" }} onClick={() => { if (optIn()) { setSaved(toggleSaved({ kind, path })); } setAsking(false); }}>موافق</button>
        <button type="button" className="r-chip r-chip--outline" style={{ minBlockSize: "2.75rem" }} onClick={() => setAsking(false)}>لا</button>
      </span>
    );
  }
  return (
    <button
      type="button" className="r-chip r-chip--outline" style={{ minBlockSize: "2.75rem" }} aria-pressed={saved}
      onClick={() => { if (!isOptedIn()) { setAsking(true); return; } setSaved(toggleSaved({ kind, path })); }}
    >
      {saved ? "محفوظ على هذا الجهاز" : "احفظ"}
    </button>
  );
}
