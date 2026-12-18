# Reading experience redesign — handover

Status on 2026-12-17: **local development only.** Nothing here is committed, pushed,
deployed, migrated or published. The site at islam-24.com is unchanged.

Independent review (agy, read-only): first pass FAIL with 6 findings, all fixed;
second pass PASS. CI has not run. See [RESULTS.md](RESULTS.md).

| Where | Branch (worktree) |
|---|---|
| Frontend | `.worktrees/frontend-reading` on `redesign/reading-experience` |
| Backend (Strapi) | `.worktrees/backend-reading` on `redesign/reading-cms` |

## Documents

| File | What it holds |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Decisions, data flow, security, measurement plan |
| [ROUTES.md](ROUTES.md) | Route inventory, live URL inventory, CMS migration inventory |
| [RESULTS.md](RESULTS.md) | PASS / FAIL / BLOCKED / NOT TESTED table, measurements, five-perspective review |
| [ROLLBACK.md](ROLLBACK.md) | How to undo each part |
| [OWNER-INPUTS.md](OWNER-INPUTS.md) | What only the owner can supply or decide |
| [guide-ar.md](guide-ar.md) | دليل لوحة التحكم بالعربية |
| [sketches/home-compositions.md](sketches/home-compositions.md) | The two home compositions and why A was chosen |
| `screenshots/before/` | Live site, 2026-12-17 (390 and 1440 px) |
| `screenshots/after/` | Local build with QA fixtures: 360/390/768/1440 px × light/dark, plus 320 px reflow |

## Preview locally (no real data, no network)

Two processes, from `.worktrees/frontend-reading`:

```bash
node qa/mock-strapi/server.mjs
```

```bash
STRAPI_INTERNAL_URL=http://127.0.0.1:1338 NEXT_PUBLIC_STRAPI_URL=http://127.0.0.1:1338 STRAPI_API_TOKEN= STRAPI_PREVIEW_TOKEN=<local-preview-token> PREVIEW_SECRET=<local-preview-secret> NEXT_PUBLIC_QA_FIXTURES=1 NEXT_PUBLIC_SITE_URL=http://localhost:3024 QURAN_HUB=on CMS_TIMEOUT_MS=3000 npx next dev -p 3024
```

Open http://localhost:3024. A striped banner marks the QA build; analytics are off
and every page is `noindex` while `NEXT_PUBLIC_QA_FIXTURES=1`.

Mock controls (POST): `/__set?name=populated|empty|one|many`, `/__mode?state=ok|down|slow|error`,
`/__reset`; GET `/__stats` for request counts. Owner preview of drafts:
`/api/preview?secret=<local-preview-secret>&type=journey&slug=qa-journey-draft`.

The `.claude/launch.json` at the workspace root also has `i24-qa-mock`,
`i24-reading-dev` and `i24-reading-prod` entries (a backup of the original file is
in the session scratchpad; see ROLLBACK.md).

## Tests

```bash
npm test
```

```bash
npx tsc --noEmit -p . && npx tsc --noEmit -p tsconfig.test.json && npx next lint
```

Backend, from `.worktrees/backend-reading`:

```bash
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --import ./tests/register.mjs --test "tests/unit/*.test.ts"
```

## What is still simulated

- All content is neutral QA fixtures («عنصر تجريبي ٠١») from `qa/mock-strapi/`, never
  imported anywhere. No real Names, verses, commentary, sources or media were created.
- The CMS is a mock that imitates the Strapi 5 REST API; the new Strapi types and the
  editorial middleware were tested with unit tests and a fake Document Service, not a
  running Strapi (see RESULTS.md, "Strapi integration harness").
- YouTube ids are fake (`QAtest00001`); QA blocked all requests to YouTube.
</content>
</invoke>
