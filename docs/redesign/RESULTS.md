# Results — 2026-12-17

Everything below ran locally against the mock CMS or in unit tests. Nothing was
deployed and CI did not run. The independent review (agy, Gemini, read-only) ran
with the owner's approval: first pass FAIL with 6 findings, all fixed, second pass
PASS (rows 35–36). This is local evidence only; CI and the real-Strapi harness are
still outstanding.

## Checks

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Frontend typecheck (app + tests) | PASS | `tsc --noEmit` on `tsconfig.json` and `tsconfig.test.json`: 0 errors |
| 2 | Frontend lint | PASS | `next lint`: no warnings or errors |
| 3 | Frontend unit tests | PASS | 18/18 (`npm test`): safe URLs/JSON-LD, Qur'an refs, Arabic normalisation, search rank, count agreement, populate params, `llms.txt` description, approval of every link target |
| 4 | Backend typecheck | PASS* | 0 errors except "not assignable to ContentType" for the new uids, which disappear when Strapi regenerates `types/generated` |
| 5 | Backend lint | NOT TESTED | no lint script in the backend |
| 6 | Backend unit tests | PASS | 28/28: canonical hash, owner check (fails closed), stripping, approve/reset/keep, publish gate, slug derivation, YouTube parsing, links, upload allowlist (SVG, HTML, polyglot, double extension, MIME and byte mismatch, size caps, bidi names) |
| 7 | Editorial middleware glue against a fake Document Service | PASS | 10 tests: owner approval with forged fields stripped; editor, API token and script refused; edit resets and blocks publish; `status=published` gated; clone reset; passage slug and duplicates; YouTube id derived; unset owner email fails closed; legacy Name written with `status=published` is reset before it is published; owner approval with a broken link publishes nothing |
| 8 | Strapi integration harness (real Strapi, throwaway SQLite, plan R8) | **BLOCKED** | `tests/integration/run.sh` builds an isolated copy (env reset, SQLite in a temp dir, local upload provider, telemetry off). Strapi crashes while loading: `better-sqlite3` 12.9 native assertion in `Statement::~Statement` during GC on Node 24.21. Not caused by this code; reproducible before any test runs. Rows 6–7 cover the logic, not the wiring into real Strapi. |
| 9 | Production build, QA data | PASS | 40 CMS requests during build |
| 10 | Production build, empty / one / many CMS | PASS | 22–23 / 24 / 190 requests (many: 100 Name pages prerendered, 1 request each) |
| 11 | Test data kept out of production bundles | PASS | Build without the QA flag: «تجريبي» and `QAtest` appear only in the QA banner string, which renders only when `NEXT_PUBLIC_QA_FIXTURES=1`. No fixture data. |
| 12 | Local crawl | PASS | 38 pages, all 200; one `h1`, `lang="ar" dir="rtl"`, a canonical (or `noindex`), and exactly one JSON-LD graph on every indexable page; Allah never typed as Person, Organization or Product; no YouTube iframe before a click |
| 13 | Screenshots 360/390/768/1440 × light/dark, plus 320 px reflow | PASS | 78 full-page captures in `screenshots/after/`, no horizontal overflow on any |
| 14 | Contrast (WCAG 2.2 AA, text) | PASS | 12 pages × 2 themes, every visible text node measured: 0 failures |
| 15 | Flow test, wide screen | PASS | Name → reference opens in the margin (text moved 0 px) → URL `?ref=passage:2-15&at=sec-1` → recording at chapter ٠:٢٠ in the persistent player → «العودة» restores scroll (Δ 0) and focus on the same link → Back closes; shared link reopens the panel |
| 16 | Flow test, phone | PASS (manual) | Same flow in a `<dialog>` sheet with real clicks in the in-app browser: focus returns to the same link, the section's references stay open, scroll unchanged. The headless automated variant, which opens the references list from script, still loses focus because that list closes; not reproduced with real clicks, so worth a second look. |
| 17 | Audio actually audible | NOT TESTED | headless browsers block autoplay; the player state and time were verified, not the sound |
| 18 | Shared link (`?ref=…&at=…`) | PASS | opens the panel at the section |
| 19 | Search with and without diacritics / hamza | PASS | «الحركات», «وَالْحَرَكَاتِ», «والحركات», «احالة»/«إحالة» all find the passage; exact marked match ranks first (unit test); reference lookup `2:15`/`٢:١٥` |
| 20 | Search XSS | PASS | `<script>` query rendered as text |
| 21 | Video fallback | PASS | before click: 0 iframes, «تشغيل من ١:٣٥», YouTube link present; after: `youtube-nocookie.com/embed/QAtest00001?…start=95`; starting audio unloads the video |
| 22 | Blocked storage | PASS | page renders, «احفظ» hidden, theme toggle still works, `/saved` explains storage is unavailable |
| 23 | Empty CMS | PASS | every index returns 404 (no shells); home shows intro and search only; sitemap lists 2 URLs. Note: the legacy `/blog` still shows «لا توجد مقالات» (unchanged legacy page) |
| 24 | One item | PASS | only sections with content render; links to missing targets are dropped |
| 25 | Many items | PASS | approval filtered by the CMS before pagination (re-tested after review: `/videos?page=76` shows the last 2, page 77 → 404); build 253 requests; full pass of 12 pages = 12 CMS requests; sitemap now lists up to 7,000 per type (was silently capped at 1,000; fixed) |
| 26 | Missing media | PASS | no file → «الملف الصوتي غير متاح حاليًا»; passage without a text edition shows no verbatim text |
| 27 | CMS unavailable (down / 503 / slow) | PASS | cached pages keep serving (200); uncached new-type pages → 500 with the Arabic error page (not a false 404); uncached prerendered Name page → static Arabic 500 (fixed); search names the section that failed; sitemap and `llms.txt` keep the last valid copy |
| 28 | Draft isolation | PASS | draft journey: 404 publicly, absent from lists, sitemap and `llms.txt`; visible only with preview cookie, `no-store` + `noindex`; wrong secret → 401; `//evil.test` slug → 404; exit to an external URL → redirected home |
| 29 | Owner preview of an empty template | PASS | journey without steps renders in preview with «لا توجد خطوات بعد…» (fixed in QA) |
| 30 | Core Web Vitals | NOT TESTED | no field data locally; First Load JS 103–113 kB per route |
| 31 | Screen reader pass | NOT TESTED | landmarks, labels and focus order checked in the accessibility tree only |
| 32 | CSP enforcement | NOT DONE | Report-Only header added; enforcing needs a report review first |
| 33 | Rate limits | NOT DONE | see ARCHITECTURE.md › Security notes (Cloudflare rule recommended) |
| 34 | CI / Security Gate / DevSecOps | NOT RUN | local only; nothing pushed |
| 35 | `./workflow verify` | **BLOCKED** | the workflow tool only targets the root `frontend/` and `backend/` folders (fixed scope map, at most 16 files per task); this work lives in worktrees, and switching branches in the root folders is not allowed. Replaced by row 36 with the owner's approval. |
| 36 | Independent review (agy, `gemini-4-neon-medium`, plan mode, sandbox) | PASS (2nd pass) | 1st pass (backend `c67fd018…`, frontend `5f611883…`): FAIL, 6 findings: legacy direct-publish ordering; unapproved relation targets; partial sitemap on probe errors; pagination before approval filter; stale async panel loads; modal sheet left open on widening. All fixed and re-tested. 2nd pass on the changed files (`f9d6bcd8…`): all 6 FIXED, no new findings. Scope: the 22 core files plus the changed ones, not every file in the diff. |
| 37 | Stale reference response after closing (slow CMS, 2.5 s) | PASS | opened a source, closed it after 150 ms; after the response arrived the panel stayed closed |
| 38 | Sheet opened on a phone, window widened | PASS | at 375 px the modal sheet opens; at 1440 px it closes and the margin panel shows the same reference |

## Defects found and fixed during QA

| Found | Fix |
|---|---|
| Six index pages had no structured data | `HubJsonLd` (CollectionPage + breadcrumb + ItemList) |
| Owner could not preview a journey with no steps | 404 only for readers; editor note in preview |
| Mixed digits (`0:20`, `5 ديسمبر 2026`, `(2)`, `1.25×`) | one formatter set in `lib/reader/time.ts`; Arabic-Indic everywhere in the reader |
| "خطوات" for any count | `countPhrase` with Arabic number agreement, unit-tested |
| Sitemap silently dropped items beyond 1,000 per type | bound raised to 7,000 and a logged warning |
| Passage search ignored an exact match in the verbatim text | rank uses heading and text; exact (marked) first |
| Uncached Name page during an outage showed Next's English "500" | static Arabic `pages/500.tsx` |
| Focus did not return to the margin link on wide screens | refocus after the closed state renders |
| Approval hash visible and editable-looking in the admin | `visible: false` (server stripped it anyway) |
| Mock CMS search field did not mirror the backend derivation | mock now uses the app's normaliser |
| Independent review: 6 findings (row 36) | fixed in `middleware.ts`, `queries.ts`, `policy.ts`, `populate.ts`, `parse.ts`, `types.ts`, `ReaderShell.tsx`, `sitemap.ts`, `llms.ts`; tests added |
| `llms.txt` described recordings and videos even when none exist | description built from published sections (`lib/seo/describe.ts`) |

## Five-perspective review (self-review; the independent review is row 36)

1. **Reader on a phone (two-minute test).** Home → «ابدأ من هنا» → a Name → a
   reference opens in a sheet → listen from the chapter → «العودة إلى موضع القراءة»
   lands on the same line. Pages are shorter and quieter than the live ones (home:
   ~8,500 px today on a 390 px phone). Risk: reference chips are small text on
   phones; owner content will tell whether summaries need more space.
2. **Owner / editor.** One status field and one rule: approve the exact revision, and
   any edit re-opens review. Preview works for names, passages, media, journeys and
   home. Gaps:
   - No preview for legacy articles.
   - The upload allowlist applies to every upload, including the apps' (SVG refused).
   - Approval needs `EDITORIAL_OWNER_EMAIL` set, or nothing can be approved.
3. **Security.**
   - Approval can't be forged from the client or an API token.
   - Preview and revalidate secrets are compared in constant time.
   - No open redirects; JSON-LD is escaped; uploads are sniffed.
   - Every link target, source and text edition must carry its own approval;
     list approval is filtered by the CMS before pagination.
   - Open items: CSP is report-only, there are no rate limits, and the real-Strapi
     integration is unverified (row 8).
4. **SEO / engineering.**
   - All 165 live URLs are kept, with one canonical and one graph per page.
   - The inventory is built only from approved data and survives outages.
   - Requests are bounded; no request-time APIs in the layout.
   - Open items: `/quran` is a 308 today (ROUTES note A); the legacy `/article` returns
     404 for uncached slugs during a CMS outage (pre-existing; worth fixing
     separately).
5. **Accessibility.**
   - AA contrast in both themes and reflow at 320 px.
   - Focus returns to the same link; 44 px targets; reduced motion respected;
     bidi isolation for Latin and numbers.
   - Open items: no screen-reader session; audio not listened to.
</content>
</invoke>
