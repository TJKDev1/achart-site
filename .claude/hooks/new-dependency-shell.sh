#!/usr/bin/env bash
# PreToolUse(Bash): a package manager command that adds a package asks the user first, like an
# edit to package.json does (new-dependency.sh). Plain `pnpm install` with no package is fine.
cmd=$(jq -r '.tool_input.command // empty' | tr -d '\r')
if grep -Eq '(^|[;&|[:space:]])(pnpm|npm|yarn|bun)[[:space:]]+(add|install|i)[[:space:]]+[^-[:space:]]' <<<"$cmd" ||
  grep -Eq '(^|[;&|[:space:]])pnpm[[:space:]]+(add|install|i)[[:space:]]+(-[A-Za-z-]+[[:space:]]+)+[^-[:space:]]' <<<"$cmd"; then
  jq -n --arg c "$cmd" '{hookSpecificOutput: {hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: ("This command may add a dependency: " + $c + ". CLAUDE.md: no new dependency without asking the user first.")}}'
fi
exit 0
