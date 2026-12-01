#!/usr/bin/env bash
# Keeps Claude attribution out of the commits cloud sessions make. The cloud
# environment adds it on its own; see "Attribution" in docs/ENVIRONMENT-CLOUD.md.
# The local terminal adds none, so this does nothing there.
[ "$CLAUDE_CODE_REMOTE" = true ] || exit 0

# The container commits as "Claude <noreply@anthropic.com>", and GitHub's
# squash merge credits every commit author with a Co-authored-by trailer.
git -C "$CLAUDE_PROJECT_DIR" config user.name 'Christian Rauh'
git -C "$CLAUDE_PROJECT_DIR" config user.email 'chris@rauh.net'
