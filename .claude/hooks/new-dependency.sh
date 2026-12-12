#!/usr/bin/env bash
# PreToolUse(Edit|Write): if an edit to package.json adds a dependency, ask the user before it
# goes through. Backs the CLAUDE.md rule "no new dependency without asking".
input=$(cat)
file=$(jq -r '.tool_input.file_path // empty' <<<"$input" | tr -d '\r')
case "$file" in
  *package.json) ;;
  *) exit 0 ;;
esac

before='{}'
[ -f "$file" ] && before=$(cat "$file")

# The file as it will look after the edit.
after=$(jq -r --arg cur "$before" '
  if .tool_name == "Write" then .tool_input.content
  elif .tool_input.replace_all then $cur | split(.tool_input.old_string) | join(.tool_input.new_string)
  else (.tool_input.old_string) as $old
    | ($cur | index($old)) as $i
    | if $i == null then $cur
      else $cur[:$i] + .tool_input.new_string + $cur[($i + ($old | length)):]
      end
  end' <<<"$input")

deps() {
  jq -r '[.dependencies, .devDependencies, .optionalDependencies, .peerDependencies]
    | map(. // {} | keys) | add | .[]' 2>/dev/null | tr -d '\r' | sort -u
}

# If the edited file can't be reconstructed as JSON, ask rather than guess.
if ! jq -e . >/dev/null 2>&1 <<<"$after"; then
  jq -n '{hookSpecificOutput: {hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: "Couldn'"'"'t read achart-site/package.json after this edit; check it adds no dependency (CLAUDE.md: no new dependency without asking)."}}'
  exit 0
fi

added=$(comm -13 <(deps <<<"$before") <(deps <<<"$after") | tr '\n' ' ' | sed 's/ $//')
[ -z "$added" ] && exit 0

reason="This edit adds dependencies to achart-site/package.json: $added. CLAUDE.md: no new dependency without asking the user first."
jq -n --arg r "$reason" '{hookSpecificOutput: {hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: $r}}'
exit 0
