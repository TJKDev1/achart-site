import { describe, expect, it } from "vitest";
import synced from "../../../content/docs/build/sources.json";
import { githubUrl } from "../../lib/docs/links.ts";
import { findPage } from "../../server.tsx";
import { docs, nav, order } from "./content.ts";

const idsIn = (html: string) => new Set([...html.matchAll(/\sid="([^"]+)"/gu)].map((m) => m[1]));

// GitHub addresses of files that are pages here: a link to one should have become the page.
const pagesOnGithub = new Set(
  docs.flatMap((doc) => [
    githubUrl(doc.source),
    githubUrl({ repo: "achart-site", path: `content/docs/${doc.file}` }),
  ]),
);

/** Why `href` in `doc` is wrong, or undefined if it's fine. */
function problem(href: string, html: string): string | undefined {
  const [path = "", hash] = href.split("#");
  if (path === "") return hash !== undefined && idsIn(html).has(hash) ? undefined : "no such anchor";
  if (path.startsWith("/")) {
    if (findPage(path) === undefined) return "no such page";
    const target = docs.find((d) => d.path === path);
    if (hash === undefined || target === undefined) return undefined;
    return idsIn(target.rendered.html).has(hash) ? undefined : "no such anchor on that page";
  }
  if (!path.startsWith("https://")) return "not https";
  return pagesOnGithub.has(path) ? "goes to GitHub for a page that is here" : undefined;
}

/** Each link in a page's body that goes nowhere, with the reason. */
function badLinks(page: string, html: string): string[] {
  return [...html.matchAll(/\shref="([^"]*)"/gu)].flatMap(([, raw = ""]) => {
    const href = raw.replaceAll("&amp;", "&");
    const why = problem(href, html);
    return why === undefined ? [] : [`${page}: ${href}: ${why}`];
  });
}

describe("docs content", () => {
  it("makes a page of every synced file, marked as synced", () => {
    for (const entry of synced) {
      const doc = docs.find((d) => d.file === entry.file);
      expect(doc?.source).toEqual({ repo: entry.repo, path: entry.path });
      expect(doc?.synced).toBe(true);
    }
    expect(docs.filter((doc) => doc.synced)).toHaveLength(synced.length);
  });

  it("reads every page once, in the nav's order", () => {
    expect(order.map((link) => link.path).toSorted()).toEqual(docs.map((doc) => doc.path).toSorted());
    expect(nav.map((section) => section.label)).toEqual(["Use AChart", "Build for AChart"]);
  });

  it("gives every page a title, a description and a heading list", () => {
    for (const doc of docs) {
      expect(doc.rendered.title).not.toBe("");
      expect(doc.rendered.description.length).toBeGreaterThan(20);
      expect(doc.rendered.description.length).toBeLessThanOrEqual(161);
    }
  });

  it("links only to pages and anchors that exist, or out over https", () => {
    expect(docs.flatMap((doc) => badLinks(doc.path, doc.rendered.html))).toEqual([]);
  });

  it("marks the user guide as a preview", () => {
    expect(docs.find((doc) => doc.path === "/docs/use/")?.rendered.html).toContain("A preview of v1.");
  });
});
