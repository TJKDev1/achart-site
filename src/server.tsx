// Renders a page to HTML. The dev server calls this on each request; the build calls it once
// per page (scripts/prerender.ts). Pages ship no Preact: it only runs here.
import { render as renderToString } from "preact-render-to-string";
import mark16 from "./brand/mark-16.svg?raw";
import mark24 from "./brand/mark-24.svg?raw";
import mark from "./brand/mark.svg?raw";
import wordmark from "./brand/wordmark.svg?raw";
import { Layout } from "./components/Layout.tsx";
import { ogImage, tabIcon, touchIcon } from "./lib/brand.ts";
import { robotsTxt, sitemapXml } from "./lib/site.ts";
import { pages, type Page } from "./pages.tsx";

export interface Assets {
  styles: string[];
  scripts: string[];
}

export { pages };

/** The client entries a page loads: `base` first, then its own. */
export function scriptsOf(page: Page): string[] {
  return ["src/client/base.ts", ...(page.scripts ?? [])];
}

/** The page at `pathname`, which may leave off a directory path's trailing slash. */
export function findPage(pathname: string): Page | undefined {
  return pages.find((page) => page.path === pathname || page.path === `${pathname}/`);
}

/** A file the site serves beside its pages, at `path` from the root. */
export interface SiteFile {
  path: string;
  /** Made on demand: the dev server asks for one file at a time. */
  body: () => string | Uint8Array;
}

/** The files crawlers, browsers and link previews look for: the head of each page links them. */
export function siteFiles(): SiteFile[] {
  const listed = pages.filter((page) => page.noindex !== true).map((page) => page.path);
  return [
    { path: "/sitemap.xml", body: () => sitemapXml(listed) },
    { path: "/robots.txt", body: () => robotsTxt() },
    { path: "/favicon.svg", body: () => tabIcon(mark) },
    { path: "/icon-24.svg", body: () => tabIcon(mark24) },
    { path: "/icon-16.svg", body: () => tabIcon(mark16) },
    { path: "/apple-touch-icon.png", body: () => touchIcon(mark) },
    { path: "/og.png", body: () => ogImage(wordmark) },
  ];
}

export function render(page: Page, assets: Assets): string {
  return `<!doctype html>${renderToString(<Layout page={page} assets={assets} />)}`;
}
