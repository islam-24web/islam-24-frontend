# Route, URL and migration inventory

## 1. Routes

Legend:
- **Kept**: same URL and behaviour.
- **Changed**: same URL, new design.
- **New**: new route; public only when it has approved, published content.

| Route | Status | Notes |
|---|---|---|
| `/` | Changed | Opening page: owner's title and intro, starting point, search, contents built only from sections that have content, owner's sequence (≤ 6). The old portal blocks are no longer rendered. |
| `/asma-allah` | Changed | Name index with in-page filter (diacritics-insensitive). `NAMES_INDEX_SCOPE` decides whether unapproved legacy Names stay listed (default: all published, as today). |
| `/asma-allah/[slug]` | Changed | Reader's margin, sections with stable anchors, read/listen/watch only when the owner supplied cues. All 99 live slugs are kept. |
| `/quran` | New, **off by default** | Without `QURAN_HUB=on` the existing permanent redirect to `/category/quran-tafsir` stays. See note A. |
| `/quran/[ref]` | New | Passage page, e.g. `/quran/2-255` or `/quran/2-255-257`. Verbatim text only with a text edition; backlinks «يُحال إلى هذا المقطع من». |
| `/journeys`, `/journeys/[slug]` | New | Owner-ordered steps; 404 until a journey has steps (owner can preview earlier). |
| `/media` | New | One entry for listening and watching (short navigation). |
| `/audio`, `/audio/[slug]` | New | Persistent player, speed, seek, chapters, transcript. `?t=` starts at a time. |
| `/videos`, `/videos/[slug]` | New | Click-to-load youtube-nocookie, chapters (`?t=`), transcript, «افتح على يوتيوب». |
| `/sources` | New | Approved reference sources with stable anchors. |
| `/search` | Changed | Grouped by type, filters, Qur'an reference lookup (`٢:٢٥٥` or `2:255`), `noindex`. |
| `/saved` | New | Device-only, opt-in saving and resume; erase control; disallowed in robots. |
| `/article/[slug]`, `/blog`, `/category/[slug]`, `/[slug]` (about, contact, privacy) | Kept | Only the shared JSON-LD graph changed (one graph per page). |
| `/api/preview`, `/api/preview/exit` | New | Owner preview (secret), no-store, noindex. |
| `/api/reference/[kind]/[slug]` | New | JSON for the margin panel; approved content only (drafts only in preview). |
| `/api/revalidate` | Changed | Timing-safe secret, new model tags, no error details. |
| `/sitemap.xml`, `/llms.txt`, `/llms-full.txt` | Changed | Built from approved, published data; keep the last valid copy during CMS outages. |
| `/robots.txt` | Changed | Adds `Disallow: /saved`. |
| `/jobs`, `/en` | Kept | Still return 410 on purpose. |
| 404 / error / 500 | Changed | Arabic, with search. No error details. A static Arabic 500 page replaces Next's English one. |

**Note A — `/quran` redirect.** The existing redirect is **permanent (308)**. Browsers
and crawlers that cached it will keep going to `/category/quran-tafsir` even after
`QURAN_HUB=on`. Before turning the hub on, the owner should decide whether to change
that redirect to temporary for a while first. Nothing was changed here.

## 2. Live URL inventory (from the live sitemap, 2026-12-17)

165 URLs. Every one keeps its URL. No URL is deleted, `noindex`ed or redirected to
home.

| Section | Count | After this change | Linkable from new pages |
|---|---|---|---|
| `/` | 1 | Changed design | — |
| `/asma-allah` | 1 | Changed design | — |
| `/asma-allah/name-*` | 99 | Same URL, new reading layout. Existing fields render as before; new sections appear only when the owner adds them. | Only after the owner approves each Name (all are awaiting the owner's selection). |
| `/article/*` | 48 | Unchanged | Only after the owner approves each article. |
| `/category/*` | 12 | Unchanged | — |
| `/blog`, `/about`, `/contact`, `/privacy` | 4 | Unchanged | — |

The full list is in the session scratchpad (`live-urls-2026-12-17.txt`). Its approval
status today is "awaiting owner selection" for all 165, because the `review` field does
not exist in production yet.

## 3. CMS migration inventory (not run anywhere)

These are **schema changes**. Starting this Strapi against a shared database would
create or alter tables. They need the owner's separate approval, a backup, and a
staging run first.

| Change | Kind | Effect on existing rows |
|---|---|---|
| `reference-source` | New collection | — |
| `quran-passage` | New collection (slug unique, derived) | — |
| `quran-surah` | New collection (no draft/publish) | — |
| `media-series` | New collection | — |
| `video` | New collection | — |
| `audio-recording` | New collection | — |
| `journey` | New collection | — |
| `reading-home` | New single type | — |
| Components `editorial.review`, `editorial.link`, `editorial.section`, `editorial.journey-step`, `media.chapter` | New component tables | — |
| `divine-name`: + `sections`, `marginLinks`, `nextStep`, `review` | Additive fields | None: new fields are empty; pages render exactly the existing fields. |
| `article`: + `review`, `searchText` | Additive fields | None until the owner approves; search falls back gracefully. |
| Upload service wrapper (`src/extensions/upload`) | Behaviour | **All** new uploads are checked against the allowlist (images, audio, PDF, VTT); SVG and HTML are refused. Existing files are untouched. |
| Document Service middleware (`src/index.ts`) | Behaviour | Governs only the new types and the `review` field of Names and articles; legacy publish is unchanged. |

No `DROP`, rename or type change. Strapi `node_modules` in this worktree is 5.41.1
while `package.json` asks for ^5.64; regenerate types (`strapi ts:generate-types`)
with the production version before deploying.

Public-role permissions for the new types (find/findOne) are **not** set by code;
the owner grants them in the admin after migration.
</content>
</invoke>
