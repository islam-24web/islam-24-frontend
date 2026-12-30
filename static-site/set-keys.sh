#!/bin/bash
# Asks for the two keys and keeps them on this Mac only, outside every repo.
# Nothing is shown on screen while pasting. Run again to replace a key.
set -euo pipefail
dir="$HOME/.config/islam24-static"
umask 077
mkdir -p "$dir"
ask() { # name, file, question, minimum length
  local v
  read -r -s -p "$3: " v; echo
  v="$(printf %s "$v" | tr -d '[:space:]')"
  if [ -z "$v" ]; then echo "  -> skipped"; return; fi
  if [ "${#v}" -lt "$4" ] || ! [[ "$v" =~ ^[A-Za-z0-9_-]+$ ]]; then echo "  -> NOT saved: this does not look like a key. Run again."; return; fi
  printf '%s=%s\n' "$1" "$v" > "$dir/$2"
  echo "  -> saved"
}
echo "Paste, then press Enter. The text stays hidden."
ask STRAPI_API_TOKEN strapi.env "1) Strapi token" 100
ask FIREBASE_WEB_API_KEY firebase.env "2) Firebase key" 30
echo "Done. Tell Claude: تم"
