#!/usr/bin/env bash
# Keeps ONE open issue per report title, only while there is a real finding.
#   report file non-empty -> create the issue, or update its body (no comment spam)
#   report file empty     -> close the issue if it is open
# Usage: report-issue.sh "<title>" <report.md>   (needs GH_TOKEN, issues: write)
set -euo pipefail
title="$1"; file="$2"
num=$(gh issue list --state open --limit 50 --json number,title \
  -q ".[] | select(.title == \"$title\") | .number" | head -1)
if [ -s "$file" ]; then
  {
    echo "_Automatic weekly DevSecOps report — $(date -u +%F). Only real findings are listed._"
    echo
    cat "$file"
    echo
    echo "How to act: fix, or record a dated owner-approved exception (max 90 days) — see \`ops/devsecops/README.md\` in the ops repo."
    echo "Run: ${GITHUB_SERVER_URL:-https://github.com}/${GITHUB_REPOSITORY:-}/actions/runs/${GITHUB_RUN_ID:-}"
  } > "$file.body"
  if [ -n "$num" ]; then gh issue edit "$num" --body-file "$file.body" >/dev/null; echo "updated issue #$num"
  else gh issue create --title "$title" --body-file "$file.body"; fi
else
  if [ -n "$num" ]; then gh issue close "$num" --comment "Clean on $(date -u +%F)." >/dev/null; echo "closed issue #$num"
  else echo "clean: no issue needed"; fi
fi
