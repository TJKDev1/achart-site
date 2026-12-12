import { describe, expect, it } from "vitest";
import { slugger, slugify } from "./slug.ts";

describe("slugify", () => {
  it("matches the ids GitHub and mdBook give headings", () => {
    expect(slugify("7. Determinism (D8)")).toBe("7-determinism-d8");
    expect(slugify("Events: `when`")).toBe("events-when");
    expect(slugify("Spaces, comments and line ends")).toBe("spaces-comments-and-line-ends");
    expect(slugify("snake_case and kebab-case")).toBe("snake_case-and-kebab-case");
    expect(slugify("Größe  zwei")).toBe("größe--zwei");
    expect(slugify("a\tb")).toBe("a-b");
  });
});

describe("slugger", () => {
  it("numbers repeated ids from 1", () => {
    const next = slugger();
    expect(next("Output")).toBe("output");
    expect(next("Output")).toBe("output-1");
    expect(next("Output")).toBe("output-2");
    expect(next("Other")).toBe("other");
  });

  it("skips an id a heading already took", () => {
    const next = slugger();
    expect(next("A 1")).toBe("a-1");
    expect(next("A")).toBe("a");
    expect(next("A")).toBe("a-2");
  });

  it("names a heading with no letters", () => {
    const next = slugger();
    expect(next("!?")).toBe("section");
    expect(next("…")).toBe("section-1");
  });

  it("starts afresh for each page", () => {
    expect(slugger()("Output")).toBe("output");
    expect(slugger()("Output")).toBe("output");
  });
});
