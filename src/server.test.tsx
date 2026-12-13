import { describe, expect, it } from "vitest";
import { soonEntries } from "./lib/build.ts";
import { pageFile, siteOrigin } from "./lib/site.ts";
import type { Page } from "./pages.tsx";
import { builds, findPage, pages, render, scriptsOf, siteFiles } from "./server.tsx";

function html(path: string): string {
  const page = findPage(path);
  if (page === undefined) throw new Error(`no page at ${path}`);
  return render(page, { styles: [], scripts: [] });
}

function soonHtml(path: string): string {
  const page = builds.soon.find((soon) => soon.path === path);
  if (page === undefined) throw new Error(`no coming-soon page at ${path}`);
  return render(page, { styles: [], scripts: [] });
}

const isNested = (page: Page) => page.path.endsWith("/") && page.path !== "/";

describe("pages", () => {
  it("have paths that make unique files", () => {
    const files = pages.map((page) => pageFile(page.path));
    expect(new Set(files).size).toBe(files.length);
  });

  it("include the 404 page and the coming-soon preview, out of search engines", () => {
    const notFound = findPage("/404.html");
    const soon = findPage("/soon/");
    expect(notFound?.noindex).toBe(true);
    expect(pages.filter((page) => page.noindex === true)).toEqual([notFound, soon]);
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

describe("builds", () => {
  const [soonHome, soonNotFound] = builds.soon;

  it("make the whole site, or only the coming-soon page and its 404", () => {
    expect(builds.site).toBe(pages);
    expect(builds.soon.map((page) => page.path)).toEqual(["/", "/404.html"]);
    expect(soonHome?.body).toBe(findPage("/soon/")?.body);
    expect(soonNotFound?.body).toBe(soonHome?.body);
  });

  it("bundle every script the coming-soon pages load", () => {
    for (const page of builds.soon) {
      for (const entry of scriptsOf(page)) expect(soonEntries).toContain(entry);
    }
  });

  it("let search engines index the coming-soon page but not its 404", () => {
    const home = soonHtml("/");
    expect(home).toContain("<title>AChart</title>");
    expect(home).toContain(`<link rel="canonical" href="${siteOrigin}/"/>`);
    expect(home).not.toContain("noindex");
    expect(soonHtml("/404.html")).toContain('<meta name="robots" content="noindex"/>');
    expect(soonHtml("/404.html")).toContain("<title>AChart</title>");
    expect(html("/soon/")).toContain("<title>AChart</title>");
  });

  it("give the coming-soon page no header or footer, whose links it can't keep", () => {
    const home = soonHtml("/");
    expect(home).not.toContain("<header");
    expect(home).not.toContain("<footer");
    expect(home.match(/<h1[\s>]/gu)).toHaveLength(1);
    expect(home).toContain("Coming soon");
    expect(html("/download/")).toContain("<header");
    expect(html("/download/")).toContain("<footer");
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

  it("list only the coming-soon page in its build's sitemap", () => {
    const soon = new Map(siteFiles("soon").map((file) => [file.path, file.body()]));
    const sitemap = String(soon.get("/sitemap.xml"));
    expect([...sitemap.matchAll(/<loc>([^<]*)<\/loc>/gu)].map((m) => m[1])).toEqual([`${siteOrigin}/`]);
    expect(soon.get("/robots.txt")).toBe(files.get("/robots.txt"));
    expect([...soon.keys()]).toEqual([...files.keys()]);
  });

  it("include every file the head links", () => {
    const home = html("/");
    const linked = [...home.matchAll(/(?:href|content)="(?:https:\/\/[^/"]+)?(\/[^"]*\.(?:svg|png))"/gu)];
    expect(linked.length).toBeGreaterThan(0);
    for (const [, path] of linked) expect(files.has(String(path))).toBe(true);
    expect(files.get("/og.png")).toBeInstanceOf(Uint8Array);
  });
});
