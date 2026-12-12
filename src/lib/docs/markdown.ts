// A docs page from its Markdown, at build time: the HTML of its body, its title and description,
// and the h2 and h3 headings for "On this page". marked parses; these overrides decide what the
// HTML may hold. Raw HTML in a file shows as text, so a synced file can't break the layout, and
// a link the site can't vouch for (javascript:, data:) becomes plain text.
import { Marked, type RendererObject, type Tokens } from "marked";
import { frontMatter } from "./front-matter.ts";
import { tokenize } from "./highlight.ts";
import { resolveLink, type Source } from "./links.ts";
import { slugger } from "./slug.ts";

interface Heading {
  id: string;
  text: string;
  depth: 2 | 3;
}

export interface RenderedDoc {
  title: string;
  description: string;
  /** Front matter: `nav`, a shorter label for the nav, and `order`, a number. */
  data: Readonly<Record<string, string>>;
  html: string;
  headings: Heading[];
}

export interface RenderOptions {
  source: Source;
  /** Page paths by source key (`sourceKey` in links.ts), for links between pages. */
  pages: ReadonlyMap<string, string>;
}

const entities: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(text: string): string {
  return text.replaceAll(/[&<>"']/gu, (char) => entities[char] ?? char);
}

const named: Readonly<Record<string, string>> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/**
 * Plain text with character references read: a heading written `x &amp; y` is "x & y", for its
 * id, its entry in "On this page" and the page title, which are escaped where they're written.
 */
export function decodeEntities(text: string): string {
  return text.replaceAll(
    /&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/giu,
    (whole, dec?: string, hex?: string, name?: string) => {
      const hexCode = hex === undefined ? undefined : Number.parseInt(hex, 16);
      const code = dec === undefined ? hexCode : Number(dec);
      // Stryker disable next-line StringLiteral: name is set whenever dec and hex aren't
      if (code === undefined) return named[name ?? ""] ?? whole;
      return code <= 0x10_ff_ff ? String.fromCodePoint(code) : whole;
    },
  );
}

/** `text` with its spaces collapsed, cut at the last word that ends within `max` characters. */
export function summarize(text: string, max = 160): string {
  const flat = text.replaceAll(/\s+/gu, " ").trim();
  if (flat.length <= max) return flat;
  const space = flat.lastIndexOf(" ", max);
  return `${flat.slice(0, space === -1 ? max : space)}…`;
}

/** The callouts: a quote that starts `[!NOTE]` or `[!WARNING]`, as on GitHub. */
const calloutMark = /^<p>\[!(NOTE|WARNING)\]\s*/u;

function callout(inner: string): string {
  const kind = calloutMark.exec(inner)?.[1];
  if (kind === undefined) return `<blockquote>\n${inner}</blockquote>\n`;
  // A marker on a line of its own leaves an empty paragraph, the only one marked emits.
  const body = inner.replace(calloutMark, "<p>").replace("<p></p>\n", "");
  const title = kind === "NOTE" ? "Note" : "Warning";
  return `<div class="callout callout-${kind.toLowerCase()}" role="note"><p class="callout-title">${title}</p>${body}</div>\n`;
}

/** A code block, coloured for the language its fence names; plain if it names none. */
export function codeBlock(text: string, lang?: string): string {
  // Stryker disable next-line StringLiteral: any text that names no language leaves the code plain
  const runs = tokenize(text, (lang ?? "").replace(/\s.*/su, "")).map(([run, kind]) =>
    kind === "" ? escapeHtml(run) : `<span class="${kind}">${escapeHtml(run)}</span>`,
  );
  return `<pre class="code"><code>${runs.join("")}</code></pre>\n`;
}

/** What rendering finds out about the page as it goes. */
interface Found {
  title: string | undefined;
  firstParagraph: string | undefined;
  headings: Heading[];
  nextId: (text: string) => string;
}

function renderer(found: Found, options: RenderOptions): RendererObject {
  return {
    heading({ tokens, depth }: Tokens.Heading) {
      const text = decodeEntities(this.parser.parseInline(tokens, this.parser.textRenderer));
      if (depth === 1 && found.title === undefined) {
        found.title = text;
        return "";
      }
      // The page's <h1> is its title; another `#` heading is a section.
      const level = Math.max(depth, 2);
      const id = found.nextId(text);
      if (level <= 3) found.headings.push({ id, text, depth: level === 2 ? 2 : 3 });
      const inner = this.parser.parseInline(tokens);
      return `<h${level} id="${id}">${inner} <a class="hash" href="#${id}" aria-label="Link to this section">#</a></h${level}>\n`;
    },
    paragraph({ tokens }: Tokens.Paragraph) {
      found.firstParagraph ??= decodeEntities(this.parser.parseInline(tokens, this.parser.textRenderer));
      return `<p>${this.parser.parseInline(tokens)}</p>\n`;
    },
    code: ({ text, lang }: Tokens.Code) => codeBlock(text, lang),
    blockquote({ tokens }: Tokens.Blockquote) {
      return callout(this.parser.parse(tokens));
    },
    html: ({ text, block }: Tokens.HTML | Tokens.Tag) =>
      block ? `<p>${escapeHtml(text)}</p>\n` : escapeHtml(text),
    link({ href, title, tokens }: Tokens.Link) {
      const inner = this.parser.parseInline(tokens);
      const target = resolveLink(href, options.source, options.pages);
      if (target === undefined) return inner;
      const hint = typeof title === "string" ? ` title="${escapeHtml(title)}"` : "";
      return `<a href="${escapeHtml(target)}"${hint}>${inner}</a>`;
    },
    image({ href, text }: Tokens.Image) {
      const target = resolveLink(href, options.source, options.pages);
      return target === undefined
        ? escapeHtml(text)
        : `<a href="${escapeHtml(target)}">${escapeHtml(text)}</a>`;
    },
  };
}

/** Renders one Markdown file. Throws if it has no title. */
export function renderDoc(markdown: string, options: RenderOptions): RenderedDoc {
  const { data, body } = frontMatter(markdown);
  const found: Found = { title: data["title"], firstParagraph: undefined, headings: [], nextId: slugger() };
  const marked = new Marked({
    gfm: true,
    renderer: renderer(found, options),
    hooks: {
      // Wide tables scroll inside the page's measure instead of widening it.
      postprocess: (html: string) =>
        html.replaceAll("<table>", '<div class="table"><table>').replaceAll("</table>", "</table></div>"),
    },
  });
  // Stryker disable next-line ObjectLiteral: it only narrows the type; no extension here is async
  const html = marked.parse(body, { async: false });
  const { title, firstParagraph, headings } = found;
  if (title === undefined) throw new Error(`docs: ${options.source.path} has no title`);
  return {
    title,
    description: data["description"] ?? summarize(firstParagraph ?? title),
    data,
    html,
    headings,
  };
}
