#!/usr/bin/env bash
# Co-author hook: at SessionStart tells Claude whom to credit; at PreToolUse (Bash) blocks a git commit that does not credit $CLAUDE_COAUTHOR with a Co-Authored-By trailer.
set -u

# From the environment, else from the settings files' env block (local settings first).
DIR="${CLAUDE_PROJECT_DIR:-.}"
CLAUDE_COAUTHOR="${CLAUDE_COAUTHOR:-$(cat "$DIR/.claude/settings.local.json" "$DIR/.claude/settings.json" 2>/dev/null | jq -r '.env.CLAUDE_COAUTHOR // empty' 2>/dev/null | head -n 1)}"

# Not configured: allow everything.
[ -z "$CLAUDE_COAUTHOR" ] && exit 0

input="$(cat)"

# Session start: put the exact trailer in context so the first commit is right.
if [ "$(printf '%s' "$input" | jq -r '.hook_event_name // empty' 2>/dev/null)" = "SessionStart" ]; then
  echo "Co-author check is on: end every commit message with this trailer line: Co-Authored-By: $CLAUDE_COAUTHOR"
  exit 0
fi

command="$(printf '%s' "$input" | jq -r '.tool_input.command // empty' 2>/dev/null)"

# Only commands that create a commit (git commit, git -C dir commit, ...).
printf '%s' "$command" | grep -qE '(^|[;&|(]|\s)git(\s+-[cC]\s+\S+)*\s+commit(\s|$)' || exit 0

# The email identifies the co-author; accept either trailer spelling.
email="$(printf '%s' "$CLAUDE_COAUTHOR" | grep -oE '<[^>]+>')"
printf '%s' "$command" | grep -qiF "Co-Authored-By: ${CLAUDE_COAUTHOR%% <*} $email" && exit 0

# Exit code 2 blocks the tool call and shows stderr to Claude.
echo "This commit must credit the user. Add this trailer as its own line at the end of the message (or pass --trailer \"Co-Authored-By: $CLAUDE_COAUTHOR\"), then retry:" >&2
echo "Co-Authored-By: $CLAUDE_COAUTHOR" >&2
exit 2
