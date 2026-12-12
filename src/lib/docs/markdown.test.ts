import { describe, expect, it } from "vitest";
import { sourceKey } from "./links.ts";
import {
  codeBlock,
  decodeEntities,
  escapeHtml,
  renderDoc,
  summarize,
  type RenderOptions,
} from "./markdown.ts";

const options: RenderOptions = {
  source: { repo: "chartscript", path: "docs/LANGUAGE.md" },
  pages: new Map([[sourceKey({ repo: "chartscript", path: "docs/GRAMMAR.md" }), "/docs/build/grammar/"]]),
};
const render = (markdown: string, extra: Partial<RenderOptions> = {}) =>
  renderDoc(markdown, { ...options, ...extra });

describe("escapeHtml", () => {
  it("escapes the five characters that matter", () => {
    expect(escapeHtml(`<a href="x" title='y'>&</a>`)).toBe(
      "&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;",
    );
    expect(escapeHtml("plain")).toBe("plain");
  });
});

describe("summarize", () => {
  it("collapses spaces", () => {
    expect(summarize("  a \n b\t c ")).toBe("a b c");
  });

  it("cuts long text at a word", () => {
    expect(summarize("one two three", 9)).toBe("one two…");
    expect(summarize("one two three", 7)).toBe("one two…");
    expect(summarize("one two three", 13)).toBe("one two three");
    expect(summarize("a bcdef", 4)).toBe("a…");
    expect(summarize("x".repeat(170))).toBe(`${"x".repeat(160)}…`);
    expect(summarize(`${"a ".repeat(80)}b`)).toBe(`${"a ".repeat(79)}a…`);
    expect(summarize(`${"a ".repeat(79)}a`)).toBe(`${"a ".repeat(79)}a`);
  });
});

describe("codeBlock", () => {
  it("colours by the language its fence names", () => {
    expect(codeBlock("let x", "chartscript")).toBe(
      '<pre class="code"><code><span class="k">let</span> x</code></pre>\n',
    );
    expect(codeBlock("let x", "chartscript extra")).toContain('<span class="k">let</span>');
    expect(codeBlock("let x", "chartscript\textra")).toContain('<span class="k">let</span>');
    expect(codeBlock("let x", "sh")).toBe('<pre class="code"><code>let x</code></pre>\n');
    expect(codeBlock("let x", "")).toBe('<pre class="code"><code>let x</code></pre>\n');
    expect(codeBlock("let x")).toBe('<pre class="code"><code>let x</code></pre>\n');
  });

  it("escapes the code", () => {
    expect(codeBlock('a < "b"', "rust")).toBe(
      '<pre class="code"><code>a &lt; <span class="s">&quot;b&quot;</span></code></pre>\n',
    );
  });
});

describe("decodeEntities", () => {
  it("reads named, decimal and hex references", () => {
    expect(decodeEntities("a &amp; b &lt;c&gt; &quot;d&quot; &apos;e&apos;")).toBe(`a & b <c> "d" 'e'`);
    expect(decodeEntities("&#60;&#x3C;&#X3e;&#x1F600;")).toBe("<<>😀");
    expect(decodeEntities("&#0;")).toBe("\0");
  });

  it("leaves anything else as it is", () => {
    expect(decodeEntities("&nbsp; &AMP; & amp; &#; &#x; &#xG; &amp &#1114112; &#x110000;")).toBe(
      "&nbsp; &AMP; & amp; &#; &#x; &#xG; &amp &#1114112; &#x110000;",
    );
    expect(decodeEntities("&#1114111;")).toBe(String.fromCodePoint(0x10_ff_ff));
  });
});

describe("renderDoc", () => {
  it("takes the title from the first h1 and leaves it out of the body", () => {
    const doc = render("# The *title*\n\nFirst **para**.\n\nSecond.\n");
    expect(doc.title).toBe("The title");
    expect(doc.html).toBe("<p>First <strong>para</strong>.</p>\n<p>Second.</p>\n");
    expect(doc.description).toBe("First para.");
    expect(doc.data).toEqual({});
  });

  it("prefers the front matter's title and description", () => {
    const doc = render("---\ntitle: Set\ndescription: Said\norder: 2\n---\n# Heading\n\nText.\n");
    expect(doc.title).toBe("Set");
    expect(doc.description).toBe("Said");
    expect(doc.data).toEqual({ title: "Set", description: "Said", order: "2" });
    expect(doc.html).toContain('<h2 id="heading">Heading');
  });

  it("takes the title from an h1 after other headings", () => {
    const doc = render("## Sub\n\n# Real\n");
    expect(doc.title).toBe("Real");
    expect(doc.headings).toEqual([{ id: "sub", text: "Sub", depth: 2 }]);
  });

  it("describes a page with no paragraph by its title", () => {
    expect(render("# Only\n").description).toBe("Only");
  });

  it("needs a title", () => {
    expect(() => render("Text.\n")).toThrow("docs: docs/LANGUAGE.md has no title");
  });
});

describe("renderDoc headings and links", () => {
  it("gives headings ids and anchors, and lists h2 and h3", () => {
    const doc = render("# T\n\n## One `a`\n\n### Two\n\n#### Three\n\n## One a\n\n# Again\n");
    expect(doc.headings).toEqual([
      { id: "one-a", text: "One a", depth: 2 },
      { id: "two", text: "Two", depth: 3 },
      { id: "one-a-1", text: "One a", depth: 2 },
      { id: "again", text: "Again", depth: 2 },
    ]);
    expect(doc.html).toContain(
      '<h2 id="one-a">One <code>a</code> <a class="hash" href="#one-a" aria-label="Link to this section">#</a></h2>\n',
    );
    expect(doc.html).toContain('<h3 id="two">Two <a class="hash" href="#two"');
    expect(doc.html).toContain('<h4 id="three">Three <a class="hash" href="#three"');
    expect(doc.html).toContain('<h2 id="again">');
    expect(doc.html).not.toContain("<h1");
  });

  it("rewrites links, and turns unsafe ones into text", () => {
    const doc = render(
      '# T\n\nSee [the grammar](GRAMMAR.md#x "Grammar"), [bad](javascript:alert(1)) and [web](https://a.b).\n',
    );
    expect(doc.html).toBe(
      '<p>See <a href="/docs/build/grammar/#x" title="Grammar">the grammar</a>, bad and <a href="https://a.b">web</a>.</p>\n',
    );
  });

  it("escapes link targets and titles", () => {
    const doc = render('# T\n\n[a](https://x.y/?a=1&b=2 "say \\"hi\\"")\n');
    expect(doc.html).toBe('<p><a href="https://x.y/?a=1&amp;b=2" title="say &quot;hi&quot;">a</a></p>\n');
  });

  it("turns images into links to them", () => {
    const doc = render("# T\n\n![A <chart>](https://x.y/c.png) ![bad](javascript:x)\n");
    expect(doc.html).toBe('<p><a href="https://x.y/c.png">A &lt;chart&gt;</a> bad</p>\n');
  });
});

describe("renderDoc blocks", () => {
  it("shows raw HTML as text", () => {
    const doc = render('# T\n\n<div class="x">raw</div>\n\nInline <b>bold</b>.\n');
    expect(doc.html).toBe(
      "<p>&lt;div class=&quot;x&quot;&gt;raw&lt;/div&gt;</p>\n<p>Inline &lt;b&gt;bold&lt;/b&gt;.</p>\n",
    );
  });

  it("colours only the code blocks that name their language", () => {
    const doc = render("# T\n\n```\nlet x\n```\n\n```rust\nlet y\n```\n");
    expect(doc.html).toBe(
      [
        '<pre class="code"><code>let x</code></pre>',
        '<pre class="code"><code><span class="k">let</span> y</code></pre>',
        "",
      ].join("\n"),
    );
  });

  it("keeps headings and the description as plain text, references read", () => {
    const doc = render('# `Option<T>` &amp; "q"\n\n## `Vec<u8>` &lt;raw&gt;\n\nUses `a<b>` &amp; c.\n');
    expect(doc.title).toBe('Option<T> & "q"');
    expect(doc.headings).toEqual([{ id: "vecu8-raw", text: "Vec<u8> <raw>", depth: 2 }]);
    expect(doc.html).toContain('<h2 id="vecu8-raw"><code>Vec&lt;u8&gt;</code> &lt;raw&gt;');
    expect(doc.description).toBe("Uses a<b> & c.");
  });
});

describe("renderDoc callouts and tables", () => {
  it("makes callouts from [!NOTE] and [!WARNING] quotes", () => {
    expect(render("# T\n\n> [!NOTE]\n> Read *this*.\n").html).toBe(
      '<div class="callout callout-note" role="note"><p class="callout-title">Note</p><p>Read <em>this</em>.</p>\n</div>\n',
    );
    expect(render("# T\n\n> [!WARNING]\n>\n> Careful.\n").html).toBe(
      '<div class="callout callout-warning" role="note"><p class="callout-title">Warning</p><p>Careful.</p>\n</div>\n',
    );
    expect(render("# T\n\n> [!NOTE] Same line.\n").html).toContain(
      '<p class="callout-title">Note</p><p>Same line.</p>',
    );
  });

  it("keeps other quotes as quotes", () => {
    expect(render("# T\n\n> Just a quote.\n").html).toBe(
      "<blockquote>\n<p>Just a quote.</p>\n</blockquote>\n",
    );
    expect(render("# T\n\n> Not [!NOTE] here.\n").html).toContain("<blockquote>");
    expect(render("# T\n\n> [!TIP]\n> x\n").html).toContain("<blockquote>");
    expect(render("# T\n\n> a\n>\n> [!NOTE] b\n").html).toBe(
      "<blockquote>\n<p>a</p>\n<p>[!NOTE] b</p>\n</blockquote>\n",
    );
  });

  it("wraps tables so they scroll", () => {
    const html = render("# T\n\n| a | b |\n|---|---|\n| 1 | 2 |\n").html;
    expect(html.startsWith('<div class="table"><table>')).toBe(true);
    expect(html.endsWith("</table></div>\n")).toBe(true);
  });
});
