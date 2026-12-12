// Code samples shown on the site, as text runs with a highlight kind.

/** k keyword, s string, n number, c comment, "" plain. */
type CodeKind = "k" | "s" | "n" | "c" | "";
export type CodePart = readonly [string, CodeKind];

const kinds: readonly CodeKind[] = ["k", "s", "n", "c"];
// Stryker disable next-line StringLiteral: the pattern only captures k, s, n or c
const kindOf = (tag: string | undefined): CodeKind => kinds.find((kind) => kind === tag) ?? "";

/** Splits code marked up as `<k>keyword</k>`, `<s>string</s>`, `<n>number</n>`, `<c>comment</c>`. */
export function highlight(source: string): CodePart[] {
  const parts: CodePart[] = [];
  let at = 0;
  for (const match of source.matchAll(/<([ksnc])>(.*?)<\/\1>/gu)) {
    if (match.index > at) parts.push([source.slice(at, match.index), ""]);
    // Stryker disable next-line StringLiteral: group 2 always matches, if only an empty string
    parts.push([match[2] ?? "", kindOf(match[1])]);
    at = match.index + match[0].length;
  }
  if (at < source.length) parts.push([source.slice(at), ""]);
  return parts;
}
