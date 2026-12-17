#!/usr/bin/env bash
# Shared commit message check: requires a Co-Authored-By trailer for the configured co-author in the final paragraph; merge commits are allowed. Usage: CheckCommitMessage.sh <message-file>
set -u

file="${1:-}"
if [ -z "$file" ] || [ ! -f "$file" ]; then
  echo "Usage: CheckCommitMessage.sh <message-file>" >&2
  exit 2
fi

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Co-author from the environment, else from the Claude settings files (local first).
coauthor="${CLAUDE_COAUTHOR:-}"
if [ -z "$coauthor" ]; then
  for settings in "$root/.claude/settings.local.json" "$root/.claude/settings.json"; do
    [ -f "$settings" ] || continue
    if command -v jq >/dev/null 2>&1; then
      coauthor="$(jq -r '.env.CLAUDE_COAUTHOR // empty' "$settings" 2>/dev/null | head -n 1)"
    else
      coauthor="$(node -e 'try{process.stdout.write(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).env.CLAUDE_COAUTHOR||"")}catch(e){}' "$settings")"
    fi
    [ -n "$coauthor" ] && break
  done
fi
if [ -z "$coauthor" ]; then
  echo "commit-msg: no CLAUDE_COAUTHOR configured (environment or .claude/settings.json); refusing the commit." >&2
  exit 1
fi

# Drop comment lines, as git does.
message="$(grep -v '^#' "$file" || true)"
trimmed="$(printf '%s' "$message" | sed -e 's/[[:space:]]*$//' | awk 'NF{found=1} found')"
if [ -z "$trimmed" ]; then
  echo "commit-msg: empty commit message." >&2
  exit 1
fi

# Merge commits are allowed without a trailer.
subject="$(printf '%s\n' "$trimmed" | head -n 1)"
case "$subject" in
  "Merge "*) exit 0 ;;
esac

# Final paragraph (paragraph mode) and paragraph count.
paragraphs="$(printf '%s\n' "$trimmed" | awk 'BEGIN{RS="";ORS="\n"} END{print NR}')"
last="$(printf '%s\n' "$trimmed" | awk 'BEGIN{RS="";ORS=""} {p=$0} END{print p}')"
wanted="Co-Authored-By: $coauthor"
if [ "$paragraphs" -ge 2 ] && printf '%s\n' "$last" | tr -d '\r' | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//' | grep -qixF "$wanted"; then
  exit 0
fi

echo "commit-msg: the commit message must end with a trailer paragraph containing this line:" >&2
echo "Co-Authored-By: $coauthor" >&2
exit 1
