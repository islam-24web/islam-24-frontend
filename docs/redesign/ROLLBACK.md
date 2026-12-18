# Rollback

Nothing has been committed, pushed, deployed or migrated, so today "rollback" means
discarding local work. Every step below discards work and needs the owner's explicit
go-ahead first.

## Local work as it stands now

| What | How to undo | Effect |
|---|---|---|
| Frontend changes | Remove the worktree `.worktrees/frontend-reading` (branch `redesign/reading-experience`) | The root `frontend/` checkout and production are untouched |
| Backend changes | Remove the worktree `.worktrees/backend-reading` (branch `redesign/reading-cms`) | Same for `backend/` |
| Backend `better-sqlite3` rebuild | Lives only in the backend worktree's own `node_modules` | Goes away with the worktree |
| Root `.claude/launch.json` | Restore the backup copied at the start of the session (`launch.json.bak` in the session scratchpad), or delete the `i24-qa-mock`, `i24-reading-dev` and `i24-reading-prod` entries | Only affects local preview buttons |
| Screenshots (`docs/redesign/screenshots`, ~10 MB) | Delete the folder before committing if they should not live in Git | Documentation only |

## After a future deploy (when the owner approves one)

1. **Frontend:** redeploy the previous Railway deployment (Railway keeps history).
   This is safe on its own: the old frontend ignores the new CMS types.
2. **Content visibility without redeploying:**
   - Withdraw (unpublish) an item in Strapi. `/api/revalidate` refreshes the pages
     that list it, the sitemap and `llms.txt`.
   - `QURAN_HUB` unset → `/quran` goes back to its redirect.
3. **Backend code:** redeploy the previous backend build. The new tables and the new
   columns on `divine-name` and `article` stay in the database; old code ignores them.
   Drop nothing during an incident.
4. **Database (last resort):** restore from the backup taken just before the
   migration. Only with the owner, because content written afterwards would be lost.

## Before the first deploy (preconditions for a safe rollback)

- Database backup taken and a restore tested.
- Migration rehearsed on a staging copy with the production Strapi version (5.64),
  types regenerated.
- `EDITORIAL_OWNER_EMAIL`, `PREVIEW_SECRET` and `STRAPI_PREVIEW_TOKEN` set by the
  owner (never shared here).
</content>
</invoke>
