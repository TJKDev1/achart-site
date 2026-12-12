#!/usr/bin/env bash
# PostToolUse(Edit|Write): format the file Claude just edited with oxfmt, if it's in this repo.
f=$(jq -r '.tool_response.filePath // .tool_input.file_path // empty' | tr -d '\r' | tr '\\' '/')
repo=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd -W 2>/dev/null || pwd)
case "$f" in
  "$repo"/src/brand/* | "$repo"/src/themes/*) exit 0 ;;
  "$repo"/*.ts | "$repo"/*.tsx | "$repo"/*.css | "$repo"/*.json | "$repo"/*.md | "$repo"/*.yml)
    [ -f "$f" ] && (cd "$repo" && pnpm exec oxfmt "$f" >/dev/null 2>&1) ;;
esac
exit 0
