import { describe, expect, it } from "vitest";
import { findPage, pages, render, scriptsOf } from "./server.tsx";

describe("pages", () => {
  it("have unique paths that end in a slash", () => {
    const paths = pages.map((page) => page.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const path of paths) expect(path).toMatch(/^\/(?:[\da-z-]+\/)*$/u);
  });

  it("are found by their path", () => {
    for (const page of pages) expect(findPage(page.path)).toBe(page);
    expect(findPage("/no-such-page/")).toBeUndefined();
  });

  it("are found without the trailing slash", () => {
    const nested = pages.filter((page) => page.path !== "/");
    for (const page of nested) expect(findPage(page.path.slice(0, -1))).toBe(page);
  });

  it("load base first", () => {
    for (const page of pages) expect(scriptsOf(page)[0]).toBe("src/client/base.ts");
  });
});

describe("render", () => {
  const [home] = pages;
  if (home === undefined) throw new Error("no home page");
  const html = render(home, { styles: ["/a.css"], scripts: ["/a.js"] });

  it("writes a whole document with its assets", () => {
    expect(html.startsWith('<!doctype html><html lang="en">')).toBe(true);
    expect(html).toContain('<link rel="stylesheet" href="/a.css"/>');
    expect(html).toContain('<script type="module" src="/a.js"></script>');
  });

  it("sets the mode before the stylesheets load", () => {
    expect(html.indexOf("achart-mode")).toBeLessThan(html.indexOf("/a.css"));
  });

  it("titles other pages after the site", () => {
    const other = { ...home, path: "/download/", title: "Download" };
    expect(render(other, { styles: [], scripts: [] })).toContain("<title>Download · AChart</title>");
    expect(html).toContain("<title>AChart</title>");
  });
});
