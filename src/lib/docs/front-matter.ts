// The front matter at the top of a docs page: `key: value` lines between two `---` lines.
// Only flat text values, which is all the docs use (title, description, nav, order).

export interface FrontMatter {
  data: Readonly<Record<string, string>>;
  /** The Markdown after the front matter. */
  body: string;
}

/** Splits off the front matter. A file without one has no data and keeps its whole text. */
export function frontMatter(source: string): FrontMatter {
  const open = /^---\r?\n/u.exec(source);
  const rest = source.slice(open?.[0].length);
  const close = /\r?\n---(?:\r?\n|$)/u.exec(rest);
  if (open === null || close === null) return { data: {}, body: source };
  const data: Record<string, string> = {};
  for (const line of rest.slice(0, close.index).split(/\r?\n/u)) {
    if (line.trim() === "") continue;
    const colon = line.indexOf(":");
    const key = line.slice(0, colon);
    if (colon === -1 || !/^[a-z][\w-]*$/u.test(key)) throw new Error(`front matter: can't read "${line}"`);
    const value = line.slice(colon + 1).trim();
    data[key] = /^(["']).*\1$/u.test(value) ? value.slice(1, -1) : value;
  }
  return { data, body: rest.slice(close.index + close[0].length) };
}
