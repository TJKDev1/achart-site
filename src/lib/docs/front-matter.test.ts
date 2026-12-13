import { describe, expect, it } from "vitest";
import { frontMatter } from "./front-matter.ts";

describe("frontMatter", () => {
  it("reads the key: value lines and returns the rest", () => {
    expect(frontMatter("---\ntitle: Hi there\norder: 2\n---\n# Body\n")).toEqual({
      data: { title: "Hi there", order: "2" },
      body: "# Body\n",
    });
  });

  it("takes quotes off and trims", () => {
    const { data } = frontMatter(`---\na: "x: y"\nb: 'z'\nc:   w  \nd: "half\ne:\n---\n`);
    expect(data).toEqual({ a: "x: y", b: "z", c: "w", d: '"half', e: "" });
  });

  it("keeps mismatched quotes, and quotes inside a value", () => {
    expect(frontMatter(`---\na: "x'\n---\n`).data).toEqual({ a: `"x'` });
    expect(frontMatter(`---\na: "x" y\nb: x "y"\n---\n`).data).toEqual({ a: '"x" y', b: 'x "y"' });
  });

  it("accepts CRLF and an end with no line break", () => {
    expect(frontMatter("---\r\na: 1\r\n---\r\nbody")).toEqual({ data: { a: "1" }, body: "body" });
    expect(frontMatter("---\na: 1\n---")).toEqual({ data: { a: "1" }, body: "" });
  });

  it("skips blank lines", () => {
    expect(frontMatter("---\n\na: 1\n  \n---\n").data).toEqual({ a: "1" });
  });

  it("leaves a file without front matter whole", () => {
    expect(frontMatter("# Title\n\n---\na: 1\n---\n")).toEqual({
      data: {},
      body: "# Title\n\n---\na: 1\n---\n",
    });
    expect(frontMatter("---\na: 1\n")).toEqual({ data: {}, body: "---\na: 1\n" });
    expect(frontMatter(" ---\na: 1\n---\n").data).toEqual({});
    expect(frontMatter("---\na: 1\n---x\n").data).toEqual({});
    expect(frontMatter("---\na: 1\nx---\n").data).toEqual({});
  });
});

describe("frontMatter keys", () => {
  it("rejects a line it can't read", () => {
    expect(() => frontMatter("---\nabc\n---\n")).toThrow(Error);
    expect(() => frontMatter("---\nnot a pair\n---\n")).toThrow('front matter: can\'t read "not a pair"');
    expect(() => frontMatter("---\nKey: x\n---\n")).toThrow(Error);
    expect(() => frontMatter("---\n- a\n---\n")).toThrow(Error);
    expect(() => frontMatter("---\nx a: 1\n---\n")).toThrow(Error);
  });

  it("allows digits, hyphens and underscores in keys after a letter", () => {
    expect(frontMatter("---\na-b_2: 1\n---\n").data).toEqual({ "a-b_2": "1" });
    expect(() => frontMatter("---\n2a: 1\n---\n")).toThrow(Error);
  });
});
