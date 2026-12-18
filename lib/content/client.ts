import "server-only";
/**
 * The only HTTP client for reading-experience content.
 *
 * - Public reads ask Strapi for status=published with the read-only API token
 *   and are cached by Next (ISR) under explicit tags.
 * - Preview reads (Draft Mode) use a separate server-only token, ask for
 *   status=draft and are never cached (cache: "no-store", no tags).
 * - Network errors, timeouts and 5xx raise CmsUnavailableError so pages can
 *   tell an outage apart from missing content (404) and ISR keeps serving the
 *   last good render instead of replacing it with an empty page.
 */

export class CmsUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CmsUnavailableError";
  }
}

const BASE = (process.env.STRAPI_INTERNAL_URL || process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337").replace(/\/$/, "");
const PUBLIC_TOKEN = process.env.STRAPI_API_TOKEN || "";
const PREVIEW_TOKEN = process.env.STRAPI_PREVIEW_TOKEN || "";
const TIMEOUT_MS = Number(process.env.CMS_TIMEOUT_MS || 8000);
const PATH_RE = /^\/[a-z0-9-]+(?:\/[A-Za-z0-9_-]+)?$/;

export interface CmsRequest {
  path: string;
  params?: Record<string, string>;
  tags?: string[];
  revalidate?: number;
  preview?: boolean;
}

export function cmsUrl(path: string, params: Record<string, string> = {}, preview = false): URL {
  if (!PATH_RE.test(path)) throw new Error(`Refusing CMS path ${path}`);
  const url = new URL(`/api${path}`, BASE);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set("status", preview ? "draft" : "published");
  return url;
}

export async function cmsGet(req: CmsRequest): Promise<unknown> {
  const preview = Boolean(req.preview);
  if (preview && !PREVIEW_TOKEN) throw new CmsUnavailableError("Preview token is not configured");
  const url = cmsUrl(req.path, req.params, preview);
  const token = preview ? PREVIEW_TOKEN : PUBLIC_TOKEN;
  const headers: HeadersInit = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      ...(preview
        ? { cache: "no-store" as const }
        : { next: { revalidate: req.revalidate ?? 300, tags: req.tags ?? [] } }),
    });
  } catch (err) {
    throw new CmsUnavailableError(`CMS request failed for ${url.pathname}: ${err instanceof Error ? err.name : "error"}`);
  }
  if (res.status === 404) return { data: null, meta: {} };
  if (!res.ok) throw new CmsUnavailableError(`CMS responded ${res.status} for ${url.pathname}`);
  try {
    return await res.json();
  } catch {
    throw new CmsUnavailableError(`CMS returned invalid JSON for ${url.pathname}`);
  }
}

/** For optional, decorative sections: an outage hides the section instead of failing the page. */
export async function cmsGetOptional(req: CmsRequest): Promise<unknown | null> {
  try {
    return await cmsGet(req);
  } catch (err) {
    if (err instanceof CmsUnavailableError) {
      console.warn(`[cms] optional section skipped: ${err.message}`);
      return null;
    }
    throw err;
  }
}
