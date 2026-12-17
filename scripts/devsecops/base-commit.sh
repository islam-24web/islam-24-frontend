#!/usr/bin/env bash
# Prints the commit to diff against for the fast lane (empty = scan whole repo).
# Branch push: merge-base with the default branch. Default branch: the "before"
# commit of the push. Fallback: the parent commit.
set -u
default="${DEFAULT_BRANCH:-main}"
before="${BEFORE_SHA:-}"
base=""
if [ "${GITHUB_REF_NAME:-}" != "$default" ]; then
  base=$(git merge-base HEAD "origin/$default" 2>/dev/null || true)
fi
if [ -z "$base" ] && [ -n "$before" ] && ! printf '%s' "$before" | grep -qE '^0+$' \
   && git cat-file -e "$before^{commit}" 2>/dev/null; then
  base="$before"
fi
[ -z "$base" ] && base=$(git rev-parse -q --verify HEAD~1 2>/dev/null || true)
printf '%s' "$base"
