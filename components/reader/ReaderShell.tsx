"use client";
/**
 * Progressive enhancement for the reader's margin.
 * Without JavaScript every reference is a normal link to its full page.
 * With JavaScript a reference opens beside the text (wide screens) or in a
 * sheet (phones) without moving the text; the URL records it (?ref=), Back
 * closes it, and "العودة إلى موضع القراءة" restores focus and position.
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useAudio, formatTime, type AudioTrack } from "@/components/media/AudioProvider";
import { setTrail } from "@/lib/reader/storage";

export interface MediaCue {
  sectionId: string | null;
  kind: "audio" | "video";
  slug: string;
  title: string;
  href: string;
  startSeconds: number | null;
}

interface RefKey { kind: string; slug: string; section: string | null; start: number | null }
type View = { status: "loading" | "error" | "ok"; key: RefKey; data?: Record<string, unknown> };

const WIDE = "(min-width: 68.75rem)";
const KINDS = new Set(["passage", "source", "audio", "video", "name", "article", "journey"]);
const str = (v: unknown) => (typeof v === "string" ? v : null);

function readParam(): RefKey | null {
  const p = new URLSearchParams(window.location.search);
  const ref = p.get("ref");
  const m = ref && /^([a-z]+):([A-Za-z0-9-]{1,120})$/.exec(ref);
  if (!m || !KINDS.has(m[1])) return null;
  const at = p.get("at");
  return { kind: m[1], slug: m[2], section: at && /^[a-z0-9-]{1,48}$/.test(at) ? at : null, start: null };
}

export default function ReaderShell({
  originPath, originTitle, cues, header, children,
}: { originPath: string; originTitle: string; cues: MediaCue[]; header?: ReactNode; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const savedY = useRef(0);
  const [view, setView] = useState<View | null>(null);
  const [stack, setStack] = useState<View[]>([]);
  const [wide, setWide] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [activePara, setActivePara] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const audio = useAudio();

  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // Track the section (and paragraph) being read, for return and listen/watch.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const update = () => {
      const line = window.innerHeight * 0.35;
      let sec: string | null = null;
      el.querySelectorAll<HTMLElement>("section[data-section]").forEach((s) => {
        if (s.getBoundingClientRect().top < line) sec = s.dataset.section ?? null;
      });
      let para: string | null = null;
      if (sec) {
        el.querySelectorAll<HTMLElement>(`section[data-section="${sec}"] p[id]`).forEach((p) => {
          if (p.getBoundingClientRect().top < line) para = p.id;
        });
      }
      setActive((v) => (view ? v : sec));
      setActivePara(para);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [view]);

  const load = useCallback(async (key: RefKey): Promise<View> => {
    try {
      const res = await fetch(`/api/reference/${key.kind}/${key.slug}`, { headers: { Accept: "application/json" } });
      if (!res.ok) return { status: "error", key };
      return { status: "ok", key, data: await res.json() };
    } catch {
      return { status: "error", key };
    }
  }, []);

  // Each panel request gets a number; a response that arrives after the reader
  // closed the panel or opened another reference is dropped.
  const request = useRef(0);
  const loadCurrent = useCallback(async (key: RefKey) => {
    const id = ++request.current;
    const result = await load(key);
    if (id === request.current) setView(result);
  }, [load]);

  const show = useCallback(async (key: RefKey, push: boolean) => {
    savedY.current = window.scrollY;
    setActive(key.section);
    setStack([]);
    setView({ status: "loading", key });
    if (push) {
      const url = new URL(window.location.href);
      url.searchParams.set("ref", `${key.kind}:${key.slug}`);
      if (key.section) url.searchParams.set("at", key.section); else url.searchParams.delete("at");
      url.hash = "";
      window.history.pushState({ i24ref: key }, "", url);
    }
    await loadCurrent(key);
  }, [loadCurrent]);

  // The opener link may be hidden while the panel is open (wide screens show
  // the panel in the margin), so focus returns only after the closed state renders.
  const refocus = useRef(false);
  const finishClose = useCallback(() => {
    request.current++;
    setView(null);
    setStack([]);
    if (sheet.current?.open) sheet.current.close();
    window.scrollTo({ top: savedY.current, behavior: "instant" as ScrollBehavior });
    refocus.current = true;
  }, []);
  useEffect(() => {
    if (view !== null || !refocus.current) return;
    refocus.current = false;
    opener.current?.focus({ preventScroll: true });
    window.scrollTo({ top: savedY.current, behavior: "instant" as ScrollBehavior });
  }, [view]);

  const close = useCallback(() => {
    if (window.history.state?.i24ref) window.history.back(); // popstate finishes
    else {
      const url = new URL(window.location.href);
      url.searchParams.delete("ref"); url.searchParams.delete("at");
      window.history.replaceState(null, "", url);
      finishClose();
    }
  }, [finishClose]);

  // Click delegation on real links.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[data-ref-kind]");
      if (!a || !KINDS.has(a.dataset.refKind ?? "")) return;
      e.preventDefault();
      opener.current = a;
      const start = a.dataset.refStart ? Number(a.dataset.refStart) : null;
      void show({ kind: a.dataset.refKind!, slug: a.dataset.refSlug!, section: a.dataset.refSection ?? null, start }, true);
    };
    el.addEventListener("click", onClick);
    return () => el.removeEventListener("click", onClick);
  }, [show]);

  // Shared links (?ref=) and Back/Forward.
  useEffect(() => {
    const initial = readParam();
    if (initial) {
      const target = initial.section ? document.getElementById(initial.section) : null;
      target?.scrollIntoView({ block: "start" });
      opener.current = root.current?.querySelector<HTMLElement>(`a[data-ref-kind="${initial.kind}"][data-ref-slug="${initial.slug}"]`) ?? null;
      void show(initial, false);
    }
    const onPop = () => {
      const k = readParam();
      if (k) void show(k, false); else finishClose();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [show, finishClose]);

  // Focus management and sheet.
  useEffect(() => {
    if (!view) return;
    if (!wide && sheet.current && !sheet.current.open) sheet.current.showModal();
    // Widening the window while the sheet is open: the margin panel takes
    // over, so the modal sheet must not stay in the top layer.
    if (wide && sheet.current?.open) sheet.current.close();
    if (view.status !== "loading") panelHeading.current?.focus();
  }, [view, wide]);

  useEffect(() => {
    if (!view || !wide) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, wide, close]);

  // Mark the active note and section (the fine rule is pure CSS).
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.querySelectorAll("[data-active]").forEach((n) => n.removeAttribute("data-active"));
    if (view?.key.section) el.querySelectorAll(`section[data-section="${view.key.section}"]`).forEach((n) => n.setAttribute("data-active", "true"));
    if (view) {
      el.querySelectorAll(`.r-note a[data-ref-kind="${view.key.kind}"][data-ref-slug="${view.key.slug}"]`)
        .forEach((a) => a.closest(".r-note")?.setAttribute("data-active", "true"));
    }
  }, [view]);

  const remember = () => setTrail({ path: originPath, anchor: activePara ?? active, label: originTitle });

  const playAudio = async (slug: string, start: number | null) => {
    const v = await load({ kind: "audio", slug, section: null, start });
    const d = v.data;
    if (v.status !== "ok" || !d || !str(d.src)) return false;
    const track: AudioTrack = {
      slug, title: str(d.title) ?? "", src: str(d.src)!,
      durationSeconds: typeof d.durationSeconds === "number" ? d.durationSeconds : null,
      chapters: Array.isArray(d.chapters) ? (d.chapters as AudioTrack["chapters"]) : [],
    };
    audio.play(track, start);
    return true;
  };

  const sectionTitle = (id: string | null) =>
    (id && root.current?.querySelector(`#${CSS.escape(id)}-h`)?.getAttribute("data-title")) || null;

  const listenCue = cues.find((c) => c.kind === "audio" && c.sectionId === active) ?? null;
  const anyAudio = cues.find((c) => c.kind === "audio") ?? null;
  const watchCue = cues.find((c) => c.kind === "video" && c.sectionId === active) ?? null;
  const anyVideo = cues.find((c) => c.kind === "video") ?? null;

  const body = view && (
    <PanelBody
      view={view}
      headingRef={panelHeading}
      section={sectionTitle(view.key.section)}
      canGoBack={stack.length > 0}
      copied={copied}
      onBack={() => { request.current++; setView(stack[stack.length - 1]); setStack((s) => s.slice(0, -1)); }}
      onOpenNested={async (key) => { setStack((s) => [...s, view]); setView({ status: "loading", key }); await loadCurrent(key); }}
      onPlay={playAudio}
      onLeave={remember}
      onCopy={async (text) => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* clipboard blocked */ } }}
      onClose={close}
    />
  );

  return (
    <div ref={root}>
      {header}
      {(anyAudio || anyVideo) && (
        <div className="r-row"><nav aria-label="طريقة المتابعة" style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBlockEnd: "1.5rem" }}>
          <span className="r-chip" aria-current="true">اقرأ</span>
          {anyAudio && (listenCue
            ? <button type="button" className="r-chip r-chip--outline" style={{ minBlockSize: "2.75rem" }} onClick={() => playAudio(listenCue.slug, listenCue.startSeconds)}>
                استمع من هذا القسم{listenCue.startSeconds !== null && <span className="r-time">&nbsp;{formatTime(listenCue.startSeconds)}</span>}
              </button>
            : <Link className="r-chip r-chip--outline" style={{ minBlockSize: "2.75rem" }} href={anyAudio.href} onClick={remember}>استمع: {anyAudio.title}</Link>)}
          {anyVideo && (
            <Link className="r-chip r-chip--outline" style={{ minBlockSize: "2.75rem" }} href={(watchCue ?? anyVideo).href} onClick={remember}>
              {watchCue ? "شاهد من هذا القسم" : `شاهد: ${anyVideo.title}`}
            </Link>
          )}
        </nav><div className="r-margin" aria-hidden="true" /></div>
      )}
      {children}
      {view && wide && (
        <section className="r-panel" role="region" aria-labelledby="r-panel-title">{body}</section>
      )}
      <dialog ref={sheet} className="r-sheet" aria-labelledby="r-panel-title" onCancel={(e) => { e.preventDefault(); close(); }}>
        {view && !wide && <div className="r-sheet-inner"><div className="r-sheet-grip" aria-hidden="true" />{body}</div>}
      </dialog>
    </div>
  );
}

function PanelBody({
  view, headingRef, section, canGoBack, copied, onBack, onOpenNested, onPlay, onLeave, onCopy, onClose,
}: {
  view: View;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  section: string | null;
  canGoBack: boolean;
  copied: boolean;
  onBack: () => void;
  onOpenNested: (k: RefKey) => void;
  onPlay: (slug: string, start: number | null) => Promise<boolean>;
  onLeave: () => void;
  onCopy: (text: string) => void;
  onClose: () => void;
}) {
  const d = view.data ?? {};
  const href = str(d.href);
  const [playError, setPlayError] = useState(false);
  const returnButton = (
    <button type="button" className="r-return" onClick={onClose}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
      العودة إلى موضع القراءة
    </button>
  );

  if (view.status === "loading") {
    return <p role="status" id="r-panel-title" className="r-muted">جارٍ التحميل…</p>;
  }
  if (view.status === "error") {
    return (
      <>
        <h2 id="r-panel-title" ref={headingRef} tabIndex={-1}>تعذّر عرض هذا المرجع هنا</h2>
        <p className="r-muted">يمكنك فتحه في صفحته الكاملة.</p>
        <div className="r-panel-actions">
          {returnButton}
          <a className="r-button r-button--quiet" href={fullHref(view.key)}>افتح الصفحة</a>
        </div>
      </>
    );
  }

  const kindLabel: Record<string, string> = { passage: "مقطع قرآني", source: "مصدر", audio: "تسجيل صوتي", video: "فيديو", name: "اسم", article: "مقالة", journey: "رحلة" };
  const related = Array.isArray(d.related) ? (d.related as Record<string, unknown>[]) : [];
  const chapters = Array.isArray(d.chapters) ? (d.chapters as { title: string; startSeconds: number }[]) : [];

  return (
    <>
      <p className="r-panel-label">{kindLabel[view.key.kind]}{section ? ` · مرتبط بـ «${section}»` : ""}</p>
      <h2 id="r-panel-title" ref={headingRef} tabIndex={-1}>{str(d.title)}</h2>

      {view.key.kind === "passage" && (
        <>
          {str(d.citation) && <p className="r-citation"><span className="r-iso">{str(d.citation)}</span></p>}
          {str(d.arabicText) && <p className="r-quran" lang="ar">{str(d.arabicText)}</p>}
          {d.edition && typeof d.edition === "object" && (
            <p className="r-citation">طبعة النص:{" "}
              <button type="button" className="r-link" onClick={() => onOpenNested({ kind: "source", slug: str((d.edition as Record<string, unknown>).slug)!, section: view.key.section, start: null })}>
                {str((d.edition as Record<string, unknown>).title)}
              </button>
            </p>
          )}
          {str(d.note) && <p style={{ marginBlockStart: "0.75rem" }}>{str(d.note)}</p>}
          {related.length > 0 && (
            <ul style={{ marginBlockStart: "1rem", display: "grid", gap: "0.5rem" }}>
              {related.map((r, i) => (
                <li key={i}>
                  {r.kind === "audio" ? (
                    <button type="button" className="r-button r-button--quiet" onClick={async () => setPlayError(!(await onPlay(str(r.slug)!, typeof r.startSeconds === "number" ? r.startSeconds : null)))}>
                      استمع: {str(r.title)}{typeof r.startSeconds === "number" && <span className="r-time">&nbsp;{formatTime(r.startSeconds)}</span>}
                    </button>
                  ) : (
                    <Link href={str(r.href) ?? "#"} className="r-link" onClick={onLeave}>{str(r.relation)}: {str(r.title)}</Link>
                  )}
                </li>
              ))}
            </ul>
          )}
          {Array.isArray(d.sources) && (d.sources as Record<string, unknown>[]).length > 0 && (
            <p className="r-citation" style={{ marginBlockStart: "0.75rem" }}>
              المصادر:{" "}
              {(d.sources as Record<string, unknown>[]).map((s, i) => (
                <span key={i}>{i > 0 && "، "}<button type="button" className="r-link" onClick={() => onOpenNested({ kind: "source", slug: str(s.slug)!, section: view.key.section, start: null })}>{str(s.title)}</button></span>
              ))}
            </p>
          )}
          <div className="r-panel-actions">
            <button type="button" className="r-button r-button--quiet" onClick={() => onCopy([str(d.citation), str(d.arabicText), `${window.location.origin}${href}`].filter(Boolean).join("\n"))}>
              {copied ? "نُسخت الإحالة" : "انسخ الإحالة مع الرابط"}
            </button>
          </div>
        </>
      )}

      {view.key.kind === "source" && (
        <dl className="r-citation" style={{ display: "grid", gap: "0.25rem" }}>
          {str(d.author) && <div><dt className="sr-only">المؤلف</dt><dd>{str(d.author)}</dd></div>}
          {str(d.edition) && <div><dt style={{ display: "inline" }}>الطبعة: </dt><dd style={{ display: "inline" }}>{str(d.edition)}</dd></div>}
          {str(d.publisher) && <div><dt style={{ display: "inline" }}>الناشر: </dt><dd style={{ display: "inline" }}>{str(d.publisher)}</dd></div>}
          {str(d.year) && <div><dt style={{ display: "inline" }}>السنة: </dt><dd style={{ display: "inline" }} className="r-iso">{str(d.year)}</dd></div>}
          {str(d.url) && <div><a className="r-link" href={str(d.url)!} rel="noopener noreferrer nofollow">افتح المصدر خارج الموقع</a></div>}
        </dl>
      )}

      {view.key.kind === "audio" && (
        <>
          {!str(d.src) && <p className="r-muted">الملف الصوتي غير متاح حاليًا.</p>}
          {str(d.src) && (
            <ul className="r-chapters" style={{ marginBlockStart: "0.5rem" }}>
              {(chapters.length ? chapters : [{ title: "من البداية", startSeconds: 0 }]).map((c) => (
                <li key={c.startSeconds}>
                  <button type="button" aria-current={view.key.start === c.startSeconds ? "true" : undefined}
                    onClick={async () => setPlayError(!(await onPlay(view.key.slug, c.startSeconds)))}>
                    <span className="r-time">{formatTime(c.startSeconds)}</span><span className="r-chapter-title">{c.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {view.key.kind === "video" && chapters.length > 0 && (
        <ul className="r-chapters" style={{ marginBlockStart: "0.5rem" }}>
          {chapters.map((c) => (
            <li key={c.startSeconds}>
              <Link href={`${href}?t=${c.startSeconds}`} onClick={onLeave} aria-current={view.key.start === c.startSeconds ? "true" : undefined}>
                <span className="r-time">{formatTime(c.startSeconds)}</span><span className="r-chapter-title">{c.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {["name", "article", "journey", "video"].includes(view.key.kind) && str(d.summary) && <p style={{ marginBlockStart: "0.5rem" }}>{str(d.summary)}</p>}
      {playError && <p role="alert" style={{ color: "var(--danger)" }}>تعذّر تشغيل التسجيل.</p>}

      <div className="r-panel-actions">
        {returnButton}
        {canGoBack && <button type="button" className="r-button r-button--quiet" onClick={onBack}>رجوع</button>}
        {href && <Link className="r-button r-button--quiet" href={view.key.start ? `${href}?t=${view.key.start}` : href} onClick={onLeave}>افتح الصفحة كاملة</Link>}
      </div>
    </>
  );
}

function fullHref(k: RefKey): string {
  const base: Record<string, string> = {
    passage: `/quran/${k.slug}`, source: `/sources#${k.slug}`, audio: `/audio/${k.slug}`, video: `/videos/${k.slug}`,
    name: `/asma-allah/${k.slug}`, article: `/article/${k.slug}`, journey: `/journeys/${k.slug}`,
  };
  return base[k.kind] ?? "/";
}
