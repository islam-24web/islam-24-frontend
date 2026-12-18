"use client";
import Link from "next/link";
import { formatTime, useAudio } from "./AudioProvider";

const RATES = [0.75, 1, 1.25, 1.5, 2];

export default function PersistentPlayer() {
  const a = useAudio();
  if (!a.track) return null;
  const total = a.duration || a.track.durationSeconds || 0;
  const current = [...a.track.chapters].reverse().find((c) => c.startSeconds <= a.time + 0.5);
  return (
    <section className="r-player" aria-label="مشغل الصوت">
      <div className="r-container r-player-row">
        <button type="button" className="r-play" onClick={a.toggle} aria-label={a.playing ? "إيقاف مؤقت" : "تشغيل"} disabled={a.error}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            {a.playing ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M17 12 7 18.5v-13z" />}
          </svg>
        </button>
        <div style={{ minInlineSize: 0 }}>
          <div className="r-player-title"><Link href={`/audio/${a.track.slug}`}>{a.track.title}</Link></div>
          {a.error ? (
            <p className="r-player-sub" role="alert" style={{ color: "var(--danger)" }}>تعذّر تشغيل الملف الصوتي الآن.</p>
          ) : (
            <div className="r-player-sub">
              <span className="r-time">{formatTime(a.time)} / {formatTime(total)}</span>
              {current && <span> · {current.title}</span>}
            </div>
          )}
          <input
            className="r-player-seek" type="range" min={0} max={Math.max(1, Math.floor(total))} step={1}
            value={Math.floor(a.time)} onChange={(e) => a.seek(Number(e.target.value))}
            aria-label="موضع التشغيل" aria-valuetext={`${formatTime(a.time)} من ${formatTime(total)}`} disabled={a.error || !total}
          />
        </div>
        <div className="r-player-tools">
          <label className="sr-only" htmlFor="r-rate">سرعة التشغيل</label>
          <select id="r-rate" value={a.rate} onChange={(e) => a.setRate(Number(e.target.value))}>
            {RATES.map((r) => <option key={r} value={r}>{r.toLocaleString("ar-u-nu-arab")}×</option>)}
          </select>
          <button type="button" className="r-icon-button" onClick={a.close} aria-label="إغلاق المشغل">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
      </div>
    </section>
  );
}
