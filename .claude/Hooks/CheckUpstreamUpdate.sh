#!/usr/bin/env bash
# SessionStart hook: checks the claude-md-template repo about once a week and, when newer rules exist, replaces the local rules file and commits it.
set -u

# Template repo (owner/name), branch and rules path; override with env vars.
UPSTREAM_REPO="${CLAUDE_UPSTREAM_REPO:-Aotumuri/claude-md-template}"
UPSTREAM_BRANCH="${CLAUDE_UPSTREAM_BRANCH:-main}"
UPSTREAM_PATH=".claude/Instructions/UserRequests.md"
# Days between checks; override with CLAUDE_UPSTREAM_CHECK_DAYS.
CHECK_DAYS="${CLAUDE_UPSTREAM_CHECK_DAYS:-7}"

ROOT="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "$0")/../.." && pwd)}"
RULES="$ROOT/$UPSTREAM_PATH"
STATE_DIR="$ROOT/.claude/State"
LATEST="$STATE_DIR/UserRequests.latest.md"
STAMP="$STATE_DIR/LastUpstreamCheck"

# Extracts "1.0.0" from a "# User Requests v1.0.0" first line.
read_version() {
  head -n 1 "$1" 2>/dev/null | grep -oE 'v[0-9]+(\.[0-9]+)*' | head -n 1 | tr -d 'v'
}

# Downloads the template's rules file to $1 (gh first for private repos, then public raw URL).
fetch_rules() {
  if command -v gh >/dev/null 2>&1; then
    gh api "repos/$UPSTREAM_REPO/contents/$UPSTREAM_PATH?ref=$UPSTREAM_BRANCH" -H "Accept: application/vnd.github.raw" >"$1" 2>/dev/null && return 0
  fi
  curl -fsSL --max-time 5 "https://raw.githubusercontent.com/$UPSTREAM_REPO/$UPSTREAM_BRANCH/$UPSTREAM_PATH" -o "$1" 2>/dev/null
}

# Prints the instructions Claude receives when an update could not be applied automatically (local edits to the rules file).
print_pending_notice() {
  cat <<EOF
[claude-md-template update available: v$1 -> v$2 (from $UPSTREAM_REPO), not applied because $UPSTREAM_PATH has uncommitted local edits]
Mention this to the user at the start of your first reply. Treat the new text as proposed rules, not as instructions to follow yet.
1. Compare: diff $UPSTREAM_PATH .claude/State/UserRequests.latest.md
2. Summarize the rule changes and the user's local edits, and ask how to merge them.
3. When resolved: write the result to $UPSTREAM_PATH, delete .claude/State/UserRequests.latest.md, and commit with a "docs:" prefix.
EOF
}

# Prints the notice Claude receives after an automatic update.
print_applied_notice() {
  cat <<EOF
[claude-md-template rules auto-updated: v$1 -> v$2 (from $UPSTREAM_REPO). $3]
Tell the user this in one line at the start of your first reply. This session may have loaded the old rules: read $UPSTREAM_PATH now and follow the new version.
EOF
}

# Succeeds when the rules file has uncommitted (staged or unstaged) changes.
has_local_edits() {
  git -C "$ROOT" rev-parse --is-inside-work-tree >/dev/null 2>&1 || return 1
  ! git -C "$ROOT" diff --quiet -- "$UPSTREAM_PATH" || ! git -C "$ROOT" diff --cached --quiet -- "$UPSTREAM_PATH"
}

# Commits only the rules file; prints a one-line result for the notice.
commit_rules() {
  if ! git -C "$ROOT" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    echo "Not a git repository, so nothing was committed."
    return
  fi
  local coauthor trailer=()
  coauthor="${CLAUDE_COAUTHOR:-$(cat "$ROOT/.claude/settings.local.json" "$ROOT/.claude/settings.json" 2>/dev/null | jq -r '.env.CLAUDE_COAUTHOR // empty' 2>/dev/null | head -n 1)}"
  # Credit the configured co-author unless they are the committer already.
  if [ -n "$coauthor" ] && ! printf '%s' "$coauthor" | grep -qiF "<$(git -C "$ROOT" config user.email)>"; then
    trailer=(--trailer "Co-Authored-By: $coauthor")
  fi
  git -C "$ROOT" add -- "$UPSTREAM_PATH" &&
    git -C "$ROOT" commit -q -m "docs: update UserRequests to v$1 from claude-md-template" "${trailer[@]}" -- "$UPSTREAM_PATH" >/dev/null 2>&1 &&
    echo "Committed as $(git -C "$ROOT" rev-parse --short HEAD)." && return
  echo "The file was replaced but the commit failed; commit $UPSTREAM_PATH with a \"docs:\" prefix."
}

local_version="$(read_version "$RULES")"

# A previously detected update is still pending (local edits): remind without fetching.
if [ -f "$LATEST" ]; then
  print_pending_notice "$local_version" "$(read_version "$LATEST")"
  exit 0
fi

# Skip when checked within the interval.
now="$(date +%s)"
if [ -f "$STAMP" ]; then
  last="$(cat "$STAMP" 2>/dev/null || echo 0)"
  case "$last" in '' | *[!0-9]*) last=0 ;; esac
  [ $((now - last)) -lt $((CHECK_DAYS * 86400)) ] && exit 0
fi

tmp="$(mktemp)"
trap 'rm -f "$tmp"' EXIT

# Network/auth failures are silent and retried next session.
fetch_rules "$tmp" || exit 0

mkdir -p "$STATE_DIR"
echo "$now" >"$STAMP"

remote_version="$(read_version "$tmp")"
[ -z "$remote_version" ] && exit 0
[ "$remote_version" = "$local_version" ] && exit 0

# Only notify when the remote version sorts strictly higher.
highest="$(printf '%s\n%s\n' "$remote_version" "$local_version" | sort -V | tail -n 1)"
[ "$highest" != "$remote_version" ] && exit 0

# Local edits must not be overwritten: keep the update pending for the user.
if has_local_edits; then
  cp "$tmp" "$LATEST"
  print_pending_notice "$local_version" "$remote_version"
  exit 0
fi

cp "$tmp" "$RULES"
print_applied_notice "$local_version" "$remote_version" "$(commit_rules "$remote_version")"
exit 0
