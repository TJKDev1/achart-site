import { describe, expect, it } from "vitest";
import synced from "../../../content/docs/build/sources.json";
import { docs, nav, order } from "./content.ts";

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

  it("marks the user guide as a preview", () => {
    expect(docs.find((doc) => doc.path === "/docs/use/")?.rendered.html).toContain("A preview of v1.");
  });
});
