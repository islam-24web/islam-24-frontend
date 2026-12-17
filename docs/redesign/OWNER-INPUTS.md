# What only the owner can supply or decide

## Content (all of it)

- Names: sections, the short answer, margin links (with relation type), the next step.
  Plus approval of each existing Name you want linked from new pages.
- Qur'anic passages: the verbatim text **and** the text edition (`reference-source`)
  it comes from, surah and ayah range, commentary, links.
- Sources: title, author, edition, publisher, year, URL.
- Videos: the YouTube URL, title, summary, poster image, original date, chapters,
  transcript.
- Audio: the file, title, summary, recording date, chapters, transcript.
- Journeys: steps, order, intro, ending.
- Home (`reading-home`): title, intro, starting point, sequence.
- Review the fallback sentence shown when the home intro is empty (`PURPOSE` in
  `app/page.tsx`), and the site description at the top of `llms.txt`
  (`lib/seo/llms.ts`). Replace or approve both.

## Settings and secrets (set by you; never pasted into chat)

| Variable | Where | Purpose |
|---|---|---|
| `EDITORIAL_OWNER_EMAIL` | backend | The only admin email allowed to approve. Unset → nothing can be approved. |
| `PREVIEW_SECRET` | frontend | Opens private preview |
| `STRAPI_PREVIEW_TOKEN` | frontend | Read-only token that can see drafts |
| `SITE_AUTHOR_NAME`, `SITE_AUTHOR_URL` | frontend | Author in structured data. Left empty, no author is claimed. |
| `QURAN_HUB=on` | frontend | Turns on `/quran`. Read ROUTES.md note A first. |
| `NAMES_INDEX_SCOPE=approved-only` | frontend | Optional: list only approved Names |

## Decisions

1. **Approve the database migration** (ROUTES.md §3) and when to run it, after a
   backup and a staging rehearsal.
2. **Public role permissions** for the new types (find/findOne) in the Strapi admin.
3. **Upload allowlist** applies to every upload, including the apps': keep it, or
   allow SVG for a specific use.
4. **Fonts:** keep loading from the current source or self-host the licensed reading
   face.
5. **Audio delivery:** Cloudinary public delivery today. Private, unpublished audio
   needs authenticated delivery (a Cloudinary setting).
6. **The `/quran` permanent redirect** before turning the hub on.
7. **CSP:** move from Report-Only to enforced once reports are clean.
8. **Rate limiting:** a Cloudflare rule for `/search` and `/api/*`.
9. **Live test article** `test-istikhara-001` is still public on islam-24.com:
   withdraw it or keep it. Nothing was changed.
10. **`sanitize-html`:** whether legacy rich text keeps the current sanitiser
    configuration (no change made).
11. **CI** and the Security Gate on a pushed branch before any merge (the independent
    `agy` review passed locally on 2026-12-17).
</content>
</invoke>
