/**
 * Optional, device-only reading state. Nothing is stored until the reader
 * opts in; only identifiers and positions are kept (no titles, no history
 * list, no timestamps finer than a day); every failure is silent and the
 * feature simply reports itself unavailable. "Erase" removes the whole key.
 */

const KEY = "i24.reader.v1";
const MAX_RESUME = 30;
const MAX_SAVED = 100;
const PATH_RE = /^\/(asma-allah|quran|article|audio|videos|journeys)\/[A-Za-z0-9-]{1,140}$/;
const ANCHOR_RE = /^[a-z0-9][a-z0-9-]{0,47}$/;

export type SavedKind = "name" | "passage" | "article" | "audio" | "video" | "journey";
export interface SavedItem { kind: SavedKind; path: string }
export interface ResumePoint { path: string; anchor?: string; t?: number; day: string }
interface State { v: 1; optIn: true; resume: ResumePoint[]; saved: SavedItem[] }

export function storageAvailable(): boolean {
  try {
    const k = "__i24_probe";
    window.localStorage.setItem(k, "1");
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

function read(): State | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw || raw.length > 50_000) return null;
    const s = JSON.parse(raw);
    if (!s || s.v !== 1 || s.optIn !== true) return null;
    return {
      v: 1, optIn: true,
      resume: Array.isArray(s.resume) ? s.resume.filter(validResume).slice(0, MAX_RESUME) : [],
      saved: Array.isArray(s.saved) ? s.saved.filter(validSaved).slice(0, MAX_SAVED) : [],
    };
  } catch {
    return null;
  }
}

function write(s: State): boolean {
  try { window.localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}

function validResume(r: unknown): r is ResumePoint {
  const x = r as ResumePoint;
  return !!x && PATH_RE.test(x.path) && (x.anchor === undefined || ANCHOR_RE.test(x.anchor)) &&
    (x.t === undefined || (Number.isFinite(x.t) && x.t >= 0 && x.t < 86400)) && /^\d{4}-\d{2}-\d{2}$/.test(x.day);
}
function validSaved(r: unknown): r is SavedItem {
  const x = r as SavedItem;
  return !!x && PATH_RE.test(x.path) && ["name", "passage", "article", "audio", "video", "journey"].includes(x.kind);
}

export function isOptedIn(): boolean { return read() !== null; }

export function optIn(): boolean {
  return read() !== null || write({ v: 1, optIn: true, resume: [], saved: [] });
}

export function eraseAll(): void {
  try { window.localStorage.removeItem(KEY); } catch { /* nothing stored */ }
}

export function saveResume(point: Omit<ResumePoint, "day">): void {
  const s = read();
  if (!s) return;
  const p: ResumePoint = { ...point, day: new Date().toISOString().slice(0, 10) };
  if (p.t !== undefined) p.t = Math.floor(p.t);
  if (!validResume(p)) return;
  s.resume = [p, ...s.resume.filter((r) => r.path !== p.path)].slice(0, MAX_RESUME);
  write(s);
}

export function getResume(path?: string): ResumePoint | null {
  const s = read();
  if (!s) return null;
  return path ? s.resume.find((r) => r.path === path) ?? null : s.resume[0] ?? null;
}

export function listSaved(): SavedItem[] { return read()?.saved ?? []; }

export function toggleSaved(item: SavedItem): boolean {
  const s = read();
  if (!s || !validSaved(item)) return false;
  const exists = s.saved.some((x) => x.path === item.path);
  s.saved = exists ? s.saved.filter((x) => x.path !== item.path) : [item, ...s.saved].slice(0, MAX_SAVED);
  write(s);
  return !exists;
}

export function isSaved(path: string): boolean { return listSaved().some((x) => x.path === path); }

/** Same-tab return trail (sessionStorage): path + anchor only, capped. */
const TRAIL = "i24.trail.v1";
export interface Trail { path: string; anchor: string | null; label: string }
export function setTrail(t: Trail): void {
  try {
    if (!/^\/[A-Za-z0-9/-]{1,160}$/.test(t.path)) return;
    sessionStorage.setItem(TRAIL, JSON.stringify({ path: t.path, anchor: t.anchor && ANCHOR_RE.test(t.anchor) ? t.anchor : null, label: t.label.slice(0, 80) }));
  } catch { /* trail unavailable: pages still carry static backlinks */ }
}
export function getTrail(): Trail | null {
  try {
    const t = JSON.parse(sessionStorage.getItem(TRAIL) || "null");
    return t && typeof t.path === "string" && typeof t.label === "string" ? t : null;
  } catch {
    return null;
  }
}
export function clearTrail(): void { try { sessionStorage.removeItem(TRAIL); } catch { /* noop */ } }
