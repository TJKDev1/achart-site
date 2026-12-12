import { describe, expect, it } from "vitest";
import { release } from "./release.ts";
import { absoluteUrl, inSection, pageFile, robotsTxt, siteOrigin, sitemapXml } from "./site.ts";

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

describe("inSection", () => {
  it("marks a section's own page and the pages under it", () => {
    expect(inSection("/marketplace/", "/marketplace/")).toBe(true);
    expect(inSection("/marketplace/harbor/", "/marketplace/")).toBe(true);
    expect(inSection("/docs/", "/docs/")).toBe(true);
    expect(inSection("/docs/scripting/alerts/", "/docs/")).toBe(true);
  });

  it("leaves other sections alone", () => {
    expect(inSection("/download/", "/marketplace/")).toBe(false);
    expect(inSection("/docs/", "/marketplace/")).toBe(false);
    expect(inSection("/404.html", "/docs/")).toBe(false);
  });

  it("never marks links to part of a page, the home page or other sites", () => {
    expect(inSection("/", "/#charting")).toBe(false);
    expect(inSection("/docs/", "/docs/#start")).toBe(false);
    expect(inSection("/docs/", "/")).toBe(false);
    expect(inSection("/", "/")).toBe(false);
    expect(inSection("/docs/", "https://github.com/TJKDev1/achart-app")).toBe(false);
    expect(inSection("https://github.com/TJKDev1/achart-app/", "https://github.com/")).toBe(false);
  });
});

describe("crawlers", () => {
  it("get a real origin once the app is out", () => {
    // The placeholder is a .example address; launch sets both.
    expect([release.released, siteOrigin.endsWith(".example")]).not.toEqual([true, true]);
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
