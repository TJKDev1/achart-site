import { describe, expect, it } from "vitest";
import { engineBook, githubUrl, joinPath, resolveLink, sourceKey } from "./links.ts";

describe("joinPath", () => {
  it("joins to the file's folder", () => {
    expect(joinPath("docs/LANGUAGE.md", "GRAMMAR.md")).toBe("docs/GRAMMAR.md");
    expect(joinPath("docs/guide/a.md", "../DESIGN.md")).toBe("docs/DESIGN.md");
    expect(joinPath("docs/guide/a.md", "./b/c.md")).toBe("docs/guide/b/c.md");
    expect(joinPath("a.md", "b.md")).toBe("b.md");
  });

  it("refuses to climb out of the repository", () => {
    expect(joinPath("docs/a.md", "../../x.md")).toBeUndefined();
    expect(joinPath("a.md", "../x.md")).toBeUndefined();
    expect(joinPath("docs/a.md", "../x.md")).toBe("x.md");
  });
});

const chartscript = { repo: "chartscript", path: "docs/LANGUAGE.md" };
const guide = { repo: "achartengine", path: "docs/guide/first-plugin.md" };
const pages = new Map([
  [sourceKey({ repo: "chartscript", path: "docs/GRAMMAR.md" }), "/docs/build/chartscript/grammar/"],
  [sourceKey({ repo: "achartengine", path: "docs/guide/other.md" }), "/docs/build/plugins/other/"],
]);

describe("resolveLink", () => {
  it("keeps anchors, site paths and web links", () => {
    expect(resolveLink("#goals", chartscript, pages)).toBe("#goals");
    expect(resolveLink("/download/", chartscript, pages)).toBe("/download/");
    expect(resolveLink("https://rustup.rs", chartscript, pages)).toBe("https://rustup.rs");
    expect(resolveLink("HTTP://x.org", chartscript, pages)).toBe("HTTP://x.org");
    expect(resolveLink("mailto:a@b.c", chartscript, pages)).toBe("mailto:a@b.c");
  });

  it("drops links with other schemes", () => {
    expect(resolveLink("javascript:alert(1)", chartscript, pages)).toBeUndefined();
    expect(resolveLink("data:text/html,x", chartscript, pages)).toBeUndefined();
    expect(resolveLink("httpx://x", chartscript, pages)).toBeUndefined();
    expect(resolveLink("xhttp://x", chartscript, pages)).toBeUndefined();
    expect(resolveLink("web+x.y-z:1", chartscript, pages)).toBeUndefined();
    expect(resolveLink("h2:x", chartscript, pages)).toBeUndefined();
    expect(resolveLink("//evil.example/x", chartscript, pages)).toBeUndefined();
    expect(resolveLink("/x//y", chartscript, pages)).toBe("/x//y");
  });

  it("sends a file that is a page here to that page, with its anchor", () => {
    expect(resolveLink("GRAMMAR.md", chartscript, pages)).toBe("/docs/build/chartscript/grammar/");
    expect(resolveLink("GRAMMAR.md#2-tokens", chartscript, pages)).toBe(
      "/docs/build/chartscript/grammar/#2-tokens",
    );
    expect(resolveLink("other.md", guide, pages)).toBe("/docs/build/plugins/other/");
  });
});

describe("resolveLink to other places", () => {
  it("sends the engine's other docs to its book", () => {
    expect(resolveLink("../DESIGN.md#6-plugin-model", guide, pages)).toBe(
      `${engineBook}DESIGN.html#6-plugin-model`,
    );
    expect(resolveLink("../adr/0001-plugin-abi.md", guide, pages)).toBe(
      `${engineBook}adr/0001-plugin-abi.html`,
    );
    expect(engineBook).toBe("https://tjkdev1.github.io/achartengine/");
  });

  it("sends everything else to GitHub", () => {
    expect(resolveLink("../../examples/x", guide, pages)).toBe(
      "https://github.com/TJKDev1/achartengine/blob/main/examples/x",
    );
    expect(resolveLink("../../README.md#a#b", guide, pages)).toBe(
      "https://github.com/TJKDev1/achartengine/blob/main/README.md#a#b",
    );
    expect(resolveLink("BUILTINS.md", chartscript, pages)).toBe(
      "https://github.com/TJKDev1/chartscript/blob/main/docs/BUILTINS.md",
    );
    // Only the engine has a book.
    expect(resolveLink("../docs/X.md", { repo: "chartscript", path: "src/a.md" }, pages)).toBe(
      "https://github.com/TJKDev1/chartscript/blob/main/docs/X.md",
    );
    expect(resolveLink("../.md", guide, pages)).toBe(
      "https://github.com/TJKDev1/achartengine/blob/main/docs/.md",
    );
    expect(resolveLink("../../docs/x.mdx", guide, pages)).toBe(
      "https://github.com/TJKDev1/achartengine/blob/main/docs/x.mdx",
    );
    expect(resolveLink("../../src/docs/x.md", guide, pages)).toBe(
      "https://github.com/TJKDev1/achartengine/blob/main/src/docs/x.md",
    );
  });

  it("reads a colon after a slash as part of a path", () => {
    expect(resolveLink("x/y:z.md", chartscript, pages)).toBe(
      "https://github.com/TJKDev1/chartscript/blob/main/docs/x/y:z.md",
    );
    expect(resolveLink("../../examples/", guide, pages)).toBe(
      "https://github.com/TJKDev1/achartengine/blob/main/examples/",
    );
  });

  it("drops a link out of the repository", () => {
    expect(resolveLink("../../../x.md", guide, pages)).toBeUndefined();
  });
});

describe("githubUrl", () => {
  it("points at the file on main", () => {
    expect(githubUrl({ repo: "chartscript", path: "docs/LANGUAGE.md" })).toBe(
      "https://github.com/TJKDev1/chartscript/blob/main/docs/LANGUAGE.md",
    );
    expect(sourceKey({ repo: "a", path: "b/c.md" })).toBe("a/b/c.md");
  });
});
