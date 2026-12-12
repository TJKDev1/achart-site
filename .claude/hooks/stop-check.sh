#!/usr/bin/env bash
# Stop: if site files changed, run the type check and the linter. On failure, exit 2 so the errors
# go back to Claude to fix. Runs only once per stop (stop_hook_active) to avoid loops.
input=$(cat)
active=$(printf '%s' "$input" | jq -r '.stop_hook_active // false')
cd "$(dirname "${BASH_SOURCE[0]}")/../.." || exit 0
if [ ! -d node_modules ]; then
  git status --porcelain -- '*.ts' '*.tsx' 2>/dev/null | grep -q . &&
    printf '{"systemMessage": "achart-site: skipped typecheck and lint; run pnpm install first."}\n'
  exit 0
fi

# "Changed" means uncommitted (incl. untracked) or committed but not yet pushed.
globs=('*.ts' '*.tsx' '*.css' '*.json')
changed=$(git status --porcelain -- "${globs[@]}" 2>/dev/null)
if [ -z "$changed" ]; then
  if git rev-parse --verify --quiet '@{upstream}' >/dev/null; then
    changed=$(git diff --name-only '@{upstream}' -- "${globs[@]}" 2>/dev/null)
  else
    changed="no upstream"
  fi
fi
[ -z "$changed" ] && exit 0

out=$( { pnpm --silent typecheck && pnpm --silent lint; } 2>&1)
[ $? -eq 0 ] && exit 0

if [ "$active" = "true" ]; then
  printf '{"systemMessage": "achart-site: pnpm typecheck or lint still fails."}\n'
  exit 0
fi
{
  echo "achart-site: pnpm typecheck/lint failed (the rules are strict; fix these before finishing):"
  printf '%s\n' "$out" | grep -Ev '^\s*$' | head -40
} >&2
exit 2
