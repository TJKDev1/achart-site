// Where the site lives and what a crawler sees: page paths and the files they become, canonical
// URLs, sitemap.xml and robots.txt.

/**
 * The site's origin, for canonical URLs, Open Graph images and the sitemap. A placeholder until
 * the domain is chosen (`.example` is reserved, so nothing resolves to it by accident); a test
 * fails if release.ts says the app is out while it's still here.
 */
export const siteOrigin = "https://achart.example";

/**
 * The file in dist/ a page path becomes. A path is a directory ending in "/" (`/download/` is
 * `download/index.html`) or a file at the root ending in ".html" (`/404.html`), for the pages a
 * static host serves by file name.
 */
export function pageFile(path: string): string {
  if (/^\/(?:[\da-z-]+\/)*$/u.test(path)) return `${path.slice(1)}index.html`;
  if (/^\/[\da-z-]+\.html$/u.test(path)) return path.slice(1);
  throw new Error(`not a page path: ${path}`);
}

/**
 * Whether the header link `href` leads to the section the page at `path` is in: that page or one
 * under it, so /docs/ is current all through the docs. Links to part of a page (`/#trading`), to
 * the home page and to other sites never are.
 */
export function inSection(path: string, href: string): boolean {
  if (!href.startsWith("/") || href === "/" || href.includes("#")) return false;
  return path.startsWith(href);
}

export function absoluteUrl(path: string): string {
  return `${siteOrigin}${path}`;
}

/** sitemap.xml listing `paths`. */
export function sitemapXml(paths: readonly string[]): string {
  const urls = paths.map((path) => `  <url><loc>${absoluteUrl(path)}</loc></url>\n`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}</urlset>
`;
}

export function robotsTxt(): string {
  return `User-agent: *
Allow: /

Sitemap: ${absoluteUrl("/sitemap.xml")}
`;
}
