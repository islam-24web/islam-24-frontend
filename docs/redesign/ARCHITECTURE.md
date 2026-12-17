# Architecture decisions

Each decision names the alternative it rejected.

## Content and editorial boundary

1. **The owner is the only source of substantive content.** No code path generates,
   completes, translates or corrects sacred text, Names, commentary, citations, counts,
   media descriptions or transcripts. Seeds, SEO text, social images and JSON-LD only
   reuse fields the owner wrote. Fallback copy is structural UI text (headings such as
   «المصادر»), plus one site-purpose sentence (`PURPOSE` in `app/page.tsx`) that the
   owner must review (OWNER-INPUTS.md).
2. **Verbatim Qur'anic text is a separate field** (`quran-passage.arabicText`) from
   commentary (`editorialNote`). It renders only when a text edition (`textEdition`,
   a `reference-source`) is linked, and it is never animated, clipped or decorated.
   The normalised copy (`searchText`) exists only for search and is derived on the
   server; clients cannot set it.
3. **Direct occurrence vs. editorial association.** Every link carries a
   `relationType` (`direct_occurrence`, `editorial_association`, `explains`,
   `recording`, `source`, `see_also`), and the UI labels it. Curated lists say
   «مجموعة مختارة وليست حصرًا». No relationship is inferred.
4. **Missing content is omitted, not faked.** Empty indexes return 404, empty sections
   are not rendered, and there are no counters or "coming soon" shells. Owners can preview
   templates before their content exists (`/api/preview`).

## Publishing policy (one policy, two layers)

- **CMS (authoritative):** a Strapi Document Service middleware
  (`backend: src/editorial/middleware.ts`) runs on create, update, clone, publish,
  bulk publish (which calls publish per document) and any write with
  `status: 'published'`.
  - It strips client-sent review fields, `searchText`, slug and `youtubeId`, then
    derives them on the server.
  - Approval is honoured only for an **admin session whose email equals
    `EDITORIAL_OWNER_EMAIL`**. If that variable is unset, every approval is refused
    (fail closed). API tokens and scripts can never approve.
  - On approval it stores `sha256(canonical JSON of the governed fields)`. Governed
    fields are listed per type in `src/editorial/fields.ts`; relations are reduced to
    `documentId` and timestamps, ids and review data are excluded.
  - Any later change to a governed field resets the status to `in_review`.
  - Publishing a new-type document requires `review.status = approved` **and** a hash
    equal to the current draft's hash.
  - A write with `status: 'published'` (any governed type, legacy included) is
    saved as a draft first, so the review reset and link checks run before the same
    publish gate (the independent review found the legacy path published first).
- **Frontend (defence in depth):** public list queries send
  `filters[review][status][$eq]=approved` so the CMS filters before pagination
  (`approvedFilter` in `lib/content/policy.ts`). Every relation (link targets,
  journey steps, home journey, sources, text editions) is fetched with its own
  review status and hidden unless approved; a passage's verbatim text needs an
  approved text edition. Legacy Names and articles stay public at their existing
  URLs, but other pages link to them only once they are approved.
- **Preview:** `/api/preview` checks `PREVIEW_SECRET` in constant time, looks the
  document up in the draft API with `STRAPI_PREVIEW_TOKEN`, and redirects only to a
  path it builds itself. `middleware.ts` marks every preview response
  `Cache-Control: private, no-store` and `X-Robots-Tag: noindex`.
  `/api/preview/exit` accepts only internal paths.
- **Invalidation:** `/api/revalidate` (timing-safe secret) maps each model to cache
  tags. Reading models also revalidate `/`, the sitemap and `llms.txt`, so publish,
  withdraw and relink all refresh the pages that list the item.

Rejected alternatives:
- Role-based approval: it would need permission changes, which are out of scope.
- Frontend-only gating: drafts would still leak through the CMS API.

## Reader's margin (signature interaction)

- References are real links (`<a href="/quran/2-15" data-ref-kind=…>`) with stable
  section anchors (`#sec-1`). Without JavaScript they open the full page.
- With JavaScript, `ReaderShell` intercepts the click:
  - Wide screens (≥ 1100 px): a margin panel opens beside the text, which stays in
    place (measured shift: 0 px).
  - Phones: a modal `<dialog>` sheet with «العودة إلى موضع القراءة».
- The URL becomes `?ref=kind:slug&at=section` through `pushState`. Shared links reopen
  the panel. Back, Escape and the return button restore scroll, focus (the same link)
  and history.
- The panel can go one level deeper (passage → source) and start a recording at an
  editor-supplied chapter. It never fabricates sync: «استمع»/«شاهد» appear only when
  the owner attached a chapter or start time.
- One persistent audio player (`AudioProvider`) lives in the root layout. Starting
  audio unloads any playing video and vice versa (`i24:media-play` event).
- Rejected alternative: footnote popovers. They hide text on phones and can't nest.

## Media

- **YouTube:** exact host allowlist and an 11-character id check, applied on both the
  server (`backend: src/editorial/youtube.ts`, derived on write) and the client
  (`lib/media/youtube.ts`). Nothing is requested from YouTube until the reader clicks.
  The player then loads `youtube-nocookie.com`, and an «افتح على يوتيوب» link always
  works. The poster comes from the owner's upload; no YouTube thumbnail is fetched.
- **Audio:** owner-uploaded files only. The upload service is wrapped to check the
  extension, MIME type and magic bytes against an allowlist. SVG and HTML are
  rejected, and file names are cleaned of control and bidi characters.

## Data access

- Typed adapters with runtime parsing (`lib/content/*`). Every list is paginated with
  a bounded page size. Relations are populated in the same request (no N+1).
- Request counts: see RESULTS.md.
- The sitemap and `llms.txt` use ISR (`revalidate = 3600`). They **throw** on CMS
  failure, so Next keeps serving the last valid copy instead of publishing a partial
  inventory. The slug inventory is bounded to 7,000 rows per type and logs a warning
  when it hits that bound.
- No request-time API calls in the root layout (respecting the CPU incident note).

## SEO / AEO / GEO

- Server-rendered Arabic (`lang="ar" dir="rtl"`) with one canonical per page.
- One JSON-LD graph per indexable page. Allah is never modelled as a `Person`,
  `Organization` or `Product`: Name pages use `DefinedTerm` inside a
  `DefinedTermSet`, and the crawl test checks this.
- `llms.txt` and `llms-full.txt` are built from approved data, with citation guidance.
- `robots.txt` disallows `/api/`, `/admin/`, `/monitoring` and `/saved`. Search
  results are `noindex, follow` but deliberately not disallowed, so crawlers can read
  the `noindex`. AI crawlers are allowed by the existing policy (unchanged in
  intent; reviewed).
- No trackers were added. The existing GTM/GA4 stays as it was, and the QA build
  disables it.

## Visual system

- Warm paper / near-black ink / deep green / restrained brass, plus a night palette
  (`app/reader.css`). Logical CSS properties throughout, and bidi isolation for Latin
  and numbers.
- Arabic-Indic digits throughout the reading UI (dates, counts, timecodes, playback
  rate). The brand «إسلام 24» is left as written.
- One geometric opening detail (the home frame ornament). Motion is subtle and
  disabled under `prefers-reduced-motion`.
- Two home compositions were sketched; A ("opening page") was chosen over B ("index
  card wall"). Reasons: `sketches/home-compositions.md`.

## Security notes

- A `Content-Security-Policy-Report-Only` header was added (`next.config.js`).
  Enforcing it is a separate step once reports are clean.
- JSON-LD is serialised with `<` escaped (`lib/safe/json-ld.ts`). URLs from the CMS
  pass `lib/safe/url.ts`.
- The error pages never show `error.message`. A static Arabic `pages/500.tsx`
  replaces Next's English fallback for prerendered routes that fail during a CMS
  outage.
- **Not implemented: rate limits.** Preview and revalidate are guarded by secrets, and
  search is bounded (≤ 4 CMS requests, cached 120 s). Per-instance in-memory limits
  are unreliable on Railway; a Cloudflare rate rule on `/search` and `/api/*` is the
  recommended control (owner's infrastructure decision).

## Measurement plan (no new trackers)

| Question | Source |
|---|---|
| Do readers reach a Name and follow a reference? | GA4 (existing) page paths with `?ref=` |
| Does the margin cause layout shift? | CrUX / Search Console Core Web Vitals (CLS) for `/asma-allah/*` |
| Are new pages indexed and canonical? | Search Console coverage, sitemap status |
| Is the CMS healthy for readers? | Railway logs: 5xx rate on new routes, `[inventory]` warnings |

Targets: LCP < 2.5 s, CLS < 0.1, INP < 200 ms at p75 on phones.
</content>
</invoke>
