#!/usr/bin/env bash
# PostToolUse(Edit|Write): format the file Claude just edited with oxfmt, if it's one of this
# repo's sources. A formatter error goes back to Claude rather than waiting for the commit hook.
f=$(jq -r '.tool_response.filePath // .tool_input.file_path // empty' | tr -d '\r' | tr '\\' '/')
repo=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && { pwd -W 2>/dev/null || pwd; })
case "$f" in
  "$repo"/*) rel=${f#"$repo"/} ;;
  *) exit 0 ;;
esac
case "$rel" in
  node_modules/* | dist/* | .ssr/* | .stryker-tmp/* | src/brand/* | src/themes/*) exit 0 ;;
  *.ts | *.tsx | *.css | *.json | *.md | *.yml) ;;
  *) exit 0 ;;
esac
[ -f "$f" ] || exit 0
out=$(cd "$repo" && pnpm exec oxfmt "$rel" 2>&1) && exit 0
jq -n --arg m "oxfmt couldn't format $rel: $out" '{systemMessage: $m}'
exit 0
