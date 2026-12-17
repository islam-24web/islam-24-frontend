#!/usr/bin/env bash
# Installs pinned, checksum-verified scanners into ~/.devsecops/bin (cached by
# actions/cache between runs). Usage: install-tools.sh gitleaks|semgrep
set -euo pipefail
GITLEAKS_VERSION="${GITLEAKS_VERSION:-8.30.1}"
GITLEAKS_SHA256="${GITLEAKS_SHA256:-551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb}"
SEMGREP_VERSION="${SEMGREP_VERSION:-1.189.0}"
bin="$HOME/.devsecops/bin"; mkdir -p "$bin"
echo "$bin" >> "${GITHUB_PATH:-/dev/null}"
case "$1" in
  gitleaks)
    if [ ! -x "$bin/gitleaks" ]; then
      tgz="gitleaks_${GITLEAKS_VERSION}_linux_x64.tar.gz"
      curl -fsSL -o "/tmp/$tgz" "https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}/$tgz"
      echo "${GITLEAKS_SHA256}  /tmp/$tgz" | sha256sum -c -
      tar -xzf "/tmp/$tgz" -C "$bin" gitleaks
    fi
    "$bin/gitleaks" version ;;
  semgrep)
    # A cached venv can break when the runner image changes Python: rebuild it.
    if ! "$HOME/.devsecops/venv/bin/semgrep" --version >/dev/null 2>&1; then
      rm -rf "$HOME/.devsecops/venv"
      python3 -m venv "$HOME/.devsecops/venv"
      "$HOME/.devsecops/venv/bin/pip" install -q "semgrep==${SEMGREP_VERSION}"
    fi
    ln -sf "$HOME/.devsecops/venv/bin/semgrep" "$bin/semgrep"
    "$bin/semgrep" --version ;;
  *) echo "unknown tool $1" >&2; exit 2 ;;
esac
