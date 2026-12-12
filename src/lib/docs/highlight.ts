// Colours the code blocks in the docs: keywords, strings, numbers and comments, in the same runs
// as the hand-marked samples in src/lib/code.ts. A scanner per language is enough for reading;
// anything it doesn't know stays plain.
import type { CodePart } from "../code.ts";

interface Language {
  /** Alternatives tried left to right at each position, as named groups (see `kindOf`). */
  pattern: RegExp;
  keywords: ReadonlySet<string>;
}

const number = String.raw`\d[\d_]*(?:\.\d+)?(?:[Ee][+-]?\d+)?`;
const doubleQuoted = String.raw`"(?:\\.|[^"\\\n])*"`;
const lineComment = String.raw`//[^\n]*`;

/** h a heading that reads as a keyword, c comment, s string, n number. */
function language(parts: { h?: string; c: string; s: string; n: string }, keywords: string): Language {
  const heading = parts.h === undefined ? "" : `(?<h>${parts.h})|`;
  return {
    pattern: new RegExp(`${heading}(?<c>${parts.c})|(?<s>${parts.s})|(?<n>${parts.n})|[A-Za-z_]\\w*`, "gmu"),
    keywords: new Set(keywords.split(" ")),
  };
}

const languages = new Map<string, Language>([
  // The keywords in chartscript/docs/LANGUAGE.md §4. Numbers may carry a unit: 25%, 4h, 1mo, 3R.
  [
    "chartscript",
    language(
      { c: lineComment, s: doubleQuoted, n: String.raw`${number}(?:mo|[mhdwR](?!\w)|%)?` },
      "indicator strategy library version input group let state fn export return use as if then else when on for in and or not is mod na true false",
    ),
  ],
  [
    "rust",
    language(
      { c: lineComment, s: doubleQuoted, n: number },
      "as async await break const continue crate dyn else enum false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while",
    ),
  ],
  // A table header such as [dependencies] reads as a keyword.
  [
    "toml",
    language(
      { h: String.raw`^\[[^\]\n]*\]`, c: String.raw`#[^\n]*`, s: `${doubleQuoted}|'[^'\\n]*'`, n: number },
      "true false",
    ),
  ],
  [
    "ts",
    language(
      {
        c: lineComment,
        s: String.raw`${doubleQuoted}|'(?:\\.|[^'\\\n])*'|` + "`(?:\\\\.|[^`\\\\])*`",
        n: number,
      },
      "as async await break case catch class const continue default else export extends false for from function if import in interface let new null of return switch this throw true try type typeof undefined while",
    ),
  ],
]);

function kindOf(match: RegExpExecArray, keywords: ReadonlySet<string>): CodePart[1] {
  const { h, c, s, n } = match.groups ?? {};
  if (h !== undefined) return "k";
  if (c !== undefined) return "c";
  if (s !== undefined) return "s";
  if (n !== undefined) return "n";
  return keywords.has(match[0]) ? "k" : "";
}

/** `code` split into highlighted runs for `lang` (chartscript, rust, toml, ts); plain otherwise. */
export function tokenize(code: string, lang: string): CodePart[] {
  const parts: CodePart[] = [];
  const push = (text: string, kind: CodePart[1]) => {
    if (text === "") return;
    const last = parts.at(-1);
    if (last?.[1] === "" && kind === "") parts[parts.length - 1] = [last[0] + text, ""];
    else parts.push([text, kind]);
  };
  const spec = languages.get(lang);
  let at = 0;
  if (spec !== undefined) {
    for (const match of code.matchAll(spec.pattern)) {
      push(code.slice(at, match.index), "");
      push(match[0], kindOf(match, spec.keywords));
      at = match.index + match[0].length;
    }
  }
  push(code.slice(at), "");
  return parts;
}
