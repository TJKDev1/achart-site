import { describe, expect, it } from "vitest";
import { absoluteUrl, pageFile, robotsTxt, siteOrigin, sitemapXml } from "./site.ts";

describe("pageFile", () => {
  it("puts a directory path's page in its index.html", () => {
    expect(pageFile("/")).toBe("index.html");
    expect(pageFile("/download/")).toBe("download/index.html");
    expect(pageFile("/docs/plugins-2/")).toBe("docs/plugins-2/index.html");
  });

  it("writes a .html path at the root as that file", () => {
    expect(pageFile("/404.html")).toBe("404.html");
  });

  it("refuses anything else", () => {
    for (const path of [
      "",
      "download/",
      "/download",
      "/a/b.html",
      "/Download/",
      "/a.htm",
      "x/404.html",
      "/404.html/",
    ]) {
      expect(() => pageFile(path)).toThrow(`not a page path: ${path}`);
    }
  });
});

describe("crawlers", () => {
  it("get the registered domain, not a reserved test name", () => {
    expect(siteOrigin).toBe("https://achart.app");
    expect(siteOrigin).not.toMatch(/\.(?:example|test|invalid|localhost)$/u);
  });

  it("get absolute URLs on the site's origin", () => {
    expect(siteOrigin).toMatch(/^https:\/\/[^/]+$/u);
    expect(absoluteUrl("/download/")).toBe(`${siteOrigin}/download/`);
  });

  it("get a sitemap of the paths", () => {
    expect(sitemapXml(["/", "/download/"])).toBe(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${siteOrigin}/</loc></url>
  <url><loc>${siteOrigin}/download/</loc></url>
</urlset>
`);
  });

  it("are pointed at the sitemap", () => {
    expect(robotsTxt()).toBe(`User-agent: *\nAllow: /\n\nSitemap: ${siteOrigin}/sitemap.xml\n`);
  });
});
