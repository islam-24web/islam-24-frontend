# Static copy of islam-24.com

- `set-keys.sh`: the owner pastes the keys once (kept in `~/.config/islam24-static`).
- `build.sh`: builds and checks. `--deploy` uploads to the test address, `--live` to islam-24.com.
- CMS edits to pages already in the copy show only after `build.sh --live`. New pages are answered by Railway until then.
- Automatic: Strapi publish/unpublish/delete → webhook → Cloudflare deploy hook → Workers Builds runs `bash static-site/build.sh --cloud`, then `npx --yes wrangler@4.176.1 deploy -c static-site/wrangler.live.jsonc` (same version as `build.sh`). A failed or incomplete build publishes nothing. The deploy hook address is a secret: it lives only in Cloudflare and Strapi.
- Category edits have no publish step, so they show with the next publish (or start a build by hand in Cloudflare).
- **Undo (back to Railway at once):** Cloudflare > islam-24.com > Workers Routes > delete `islam-24.com/*`. DNS was never changed.
- The route is set to "Fail open" (over 100,000 requests a day, visitors go to Railway). The route is kept in the Cloudflare dashboard only: a `routes` entry in `wrangler.live.jsonc` makes every deploy reset it to "Fail closed".
