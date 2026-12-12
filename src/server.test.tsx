import { describe, expect, it } from "vitest";
import { pageFile, siteOrigin } from "./lib/site.ts";
import type { Page } from "./pages.tsx";
import { findPage, pages, render, scriptsOf, siteFiles } from "./server.tsx";

function html(path: string): string {
  const page = findPage(path);
  if (page === undefined) throw new Error(`no page at ${path}`);
  return render(page, { styles: [], scripts: [] });
}

const isNested = (page: Page) => page.path.endsWith("/") && page.path !== "/";

describe("pages", () => {
  it("have paths that make unique files", () => {
    const files = pages.map((page) => pageFile(page.path));
    expect(new Set(files).size).toBe(files.length);
  });

  it("include the 404 page, out of search engines", () => {
    const notFound = findPage("/404.html");
    expect(notFound?.noindex).toBe(true);
    expect(pages.filter((page) => page.noindex === true)).toEqual([notFound]);
  });

  it("are found by their path", () => {
    for (const page of pages) expect(findPage(page.path)).toBe(page);
    expect(findPage("/no-such-page/")).toBeUndefined();
    expect(findPage("/404.html/")).toBeUndefined();
  });

  it("are found without the trailing slash", () => {
    const nested = pages.filter((page) => isNested(page));
    for (const page of nested) expect(findPage(page.path.slice(0, -1))).toBe(page);
  });

  it("load base first", () => {
    for (const page of pages) expect(scriptsOf(page)[0]).toBe("src/client/base.ts");
  });
});

describe("render", () => {
  const [home] = pages;
  if (home === undefined) throw new Error("no home page");
  const homeHtml = render(home, { styles: ["/a.css"], scripts: ["/a.js"] });

  it("writes a whole document with its assets", () => {
    expect(homeHtml.startsWith('<!doctype html><html lang="en">')).toBe(true);
    expect(homeHtml).toContain('<link rel="stylesheet" href="/a.css"/>');
    expect(homeHtml).toContain('<script type="module" src="/a.js"></script>');
  });

  it("sets the mode before the stylesheets load", () => {
    expect(homeHtml.indexOf("achart-mode")).toBeLessThan(homeHtml.indexOf("/a.css"));
  });

  it("titles other pages after the site", () => {
    const other = { ...home, path: "/download/", title: "Download" };
    expect(render(other, { styles: [], scripts: [] })).toContain("<title>Download · AChart</title>");
    expect(homeHtml).toContain("<title>AChart</title>");
  });
});

describe("head", () => {
  it("gives each listed page a canonical URL and a link preview", () => {
    const download = html("/download/");
    expect(download).toContain(`<link rel="canonical" href="${siteOrigin}/download/"/>`);
    expect(download).toContain(`<meta property="og:url" content="${siteOrigin}/download/"/>`);
    expect(download).toContain('<meta property="og:title" content="Download · AChart"/>');
    expect(download).toContain(`<meta name="twitter:image" content="${siteOrigin}/og.png"/>`);
    expect(download).not.toContain("noindex");
  });

  it("keeps the 404 page out of search engines", () => {
    const notFound = html("/404.html");
    expect(notFound).toContain('<meta name="robots" content="noindex"/>');
    expect(notFound).not.toContain("canonical");
    expect(notFound).not.toContain("og:url");
  });

  it("sets a theme colour for each mode", () => {
    const home = html("/");
    expect(home).toMatch(
      /<meta name="theme-color" media="\(prefers-color-scheme: dark\)" content="#[\dA-F]{6}"\/>/u,
    );
    expect(home).toMatch(
      /<meta name="theme-color" media="\(prefers-color-scheme: light\)" content="#[\dA-F]{6}"\/>/u,
    );
  });
});

/** The header links a page marks as its section. */
const current = (path: string) =>
  [...html(path).matchAll(/<a href="(?<href>[^"]*)" aria-current="page">/gu)].map((m) => m.groups?.["href"]);

describe("header", () => {
  it("marks the section the page is in", () => {
    // Once in the wide nav and once in the narrow menu.
    expect(current("/marketplace/")).toEqual(["/marketplace/", "/marketplace/"]);
    expect(current("/marketplace/harbor/")).toEqual(["/marketplace/", "/marketplace/"]);
    expect(current("/docs/")).toEqual(["/docs/", "/docs/"]);
  });

  it("puts the links behind a menu that works without a script", () => {
    expect(html("/download/")).toMatch(
      /<details class="menu" data-menu="true"><summary class="btn btn-quiet">Menu<\/summary><nav class="menu-links" aria-label="Main"><a href="\/#charting">/u,
    );
  });

  it("marks nothing on pages outside the header's sections", () => {
    for (const path of ["/", "/download/", "/neutrality/", "/404.html"]) expect(current(path)).toEqual([]);
  });
});

describe("siteFiles", () => {
  const files = new Map(siteFiles().map((file) => [file.path, file.body()]));

  it("list every page but the 404 in the sitemap", () => {
    const sitemap = String(files.get("/sitemap.xml"));
    for (const page of pages) {
      expect(sitemap.includes(`<loc>${siteOrigin}${page.path}</loc>`)).toBe(page.noindex !== true);
    }
  });

  it("include every file the head links", () => {
    const home = html("/");
    const linked = [...home.matchAll(/(?:href|content)="(?:https:\/\/[^/"]+)?(\/[^"]*\.(?:svg|png))"/gu)];
    expect(linked.length).toBeGreaterThan(0);
    for (const [, path] of linked) expect(files.has(String(path))).toBe(true);
    expect(files.get("/og.png")).toBeInstanceOf(Uint8Array);
  });
});
