#!/usr/bin/env bash
# Bootstrap after git clone: enables the repository's git hooks (core.hooksPath) and installs dependencies when pnpm is available.
set -eu

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"

chmod +x .githooks/* Scripts/*.sh
git config core.hooksPath .githooks
echo "core.hooksPath set to .githooks"

if command -v pnpm >/dev/null 2>&1; then
  pnpm install --frozen-lockfile
else
  echo "pnpm not found; install pnpm and run 'pnpm install --frozen-lockfile'." >&2
fi
