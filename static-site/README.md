# Static copy of islam-24.com

- `set-keys.sh`: the owner pastes the keys once (kept in `~/.config/islam24-static`).
- `build.sh`: builds and checks. `--deploy` uploads to the test address, `--live` to islam-24.com.
- CMS edits to pages already in the copy show only after `build.sh --live`. New pages are answered by Railway until then.
- **Undo (back to Railway at once):** Cloudflare > islam-24.com > Workers Routes > delete `islam-24.com/*`. DNS was never changed.
