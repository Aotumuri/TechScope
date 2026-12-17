---
name: handoff
description: Saves the current task state to .claude/State/Handoff.md so the user can /clear and resume in a fresh, cheap context.
disable-model-invocation: true
---

Write `.claude/State/Handoff.md` (create the folder if needed; it is git-ignored), replacing any previous file. Keep it under 60 lines and use these headings:

- `## Goal`: what the user ultimately wants, in one or two sentences.
- `## Done`: what is finished, with the files changed.
- `## Decisions`: choices made and why, so they are not re-litigated.
- `## Verify`: the exact commands that check the work, and their last result.
- `## Next`: the remaining steps, in order, with the first one concrete enough to start immediately.
- `## Gotchas`: anything that wasted time in this session.

Write facts, not narrative. Do not paste file contents; reference paths and line numbers.

Then tell the user, in their language, to run `/clear` and start the new session with:

```
Read .claude/State/Handoff.md and continue from "Next".
```
