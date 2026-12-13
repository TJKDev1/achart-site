import { describe, expect, it } from "vitest";
import { buildNav, docPath, navLabel, neighbours, pageOrder, readingOrder, type DocEntry } from "./nav.ts";

describe("docPath", () => {
  it("makes a page path from a file under content/docs", () => {
    expect(docPath("use/index.md")).toBe("/docs/use/");
    expect(docPath("use/trading.md")).toBe("/docs/use/trading/");
    expect(docPath("build/chartscript/language.md")).toBe("/docs/build/chartscript/language/");
    expect(docPath("build/plugins/first-plugin-2.md")).toBe("/docs/build/plugins/first-plugin-2/");
    expect(docPath("use/plugins/index.md")).toBe("/docs/use/plugins/");
  });

  it("rejects other names", () => {
    for (const file of [
      "index.md",
      "use/Trading.md",
      "use/a b.md",
      "use/a.txt",
      "use/.md",
      "/use/a.md",
      "use/a.md.bak",
      "x/use/a.md ",
    ]) {
      expect(() => docPath(file)).toThrow(`docs: ${file} isn't a lower-case path to a .md file`);
    }
  });
});

describe("pageOrder", () => {
  it("reads the front matter's order, or falls back", () => {
    expect(pageOrder("3", 9, "a.md")).toBe(3);
    expect(pageOrder("-1.5", 9, "a.md")).toBe(-1.5);
    expect(pageOrder(" 2 ", 9, "a.md")).toBe(2);
    expect(pageOrder(undefined, 9, "a.md")).toBe(9);
  });

  it("refuses an order that isn't a finite number", () => {
    for (const order of ["", " ", "two", "1x", "Infinity", "NaN"]) {
      expect(() => pageOrder(order, 0, "use/a.md")).toThrow(
        `docs: use/a.md has order "${order}", which isn't a number`,
      );
    }
  });
});

describe("navLabel", () => {
  it("drops a prefix and starts with a capital", () => {
    expect(navLabel("ChartScript: built-ins")).toBe("Built-ins");
    expect(navLabel("ChartScript: language draft")).toBe("Language draft");
    expect(navLabel("Your first plugin")).toBe("Your first plugin");
    expect(navLabel("a: b: c")).toBe("B: c");
    expect(navLabel("x:y")).toBe("X:y");
    expect(navLabel("::a: b")).toBe("::a: b");
    expect(navLabel("a:  b")).toBe("B");
    expect(navLabel("")).toBe("");
  });
});

const entry = (path: string, label: string, order = 0): DocEntry => ({ path, label, order });

const sections = [
  { dir: "use", label: "Use" },
  {
    dir: "build",
    label: "Build",
    groups: [
      { dir: "script", label: "Script" },
      { dir: "plugins", label: "Plugins" },
    ],
  },
];

const entries = [
  entry("/docs/build/plugins/guide/", "Guide"),
  entry("/docs/use/trading/", "Trading", 3),
  entry("/docs/use/", "Use index"),
  entry("/docs/use/start/", "Start", 1),
  entry("/docs/build/", "Build index"),
  entry("/docs/build/script/grammar/", "Grammar", 1),
  entry("/docs/build/script/language/", "Language", 0),
  entry("/docs/use/charts/", "Charts", 2),
  entry("/docs/use/b/", "B", 2),
];

const nav = buildNav(entries, sections);

describe("buildNav", () => {
  it("puts each page in its section or group, in order", () => {
    expect(nav).toEqual([
      {
        label: "Use",
        path: "/docs/use/",
        links: [
          { path: "/docs/use/start/", label: "Start" },
          { path: "/docs/use/b/", label: "B" },
          { path: "/docs/use/charts/", label: "Charts" },
          { path: "/docs/use/trading/", label: "Trading" },
        ],
        groups: [],
      },
      {
        label: "Build",
        path: "/docs/build/",
        links: [],
        groups: [
          {
            label: "Script",
            links: [
              { path: "/docs/build/script/language/", label: "Language" },
              { path: "/docs/build/script/grammar/", label: "Grammar" },
            ],
          },
          { label: "Plugins", links: [{ path: "/docs/build/plugins/guide/", label: "Guide" }] },
        ],
      },
    ]);
  });
});

describe("buildNav refusals", () => {
  it("needs an index page for each section", () => {
    expect(() =>
      buildNav(
        entries.filter((e) => e.path !== "/docs/build/"),
        sections,
      ),
    ).toThrow("docs: /docs/build/ has no index.md");
  });

  it("refuses a page outside every section and group", () => {
    expect(() => buildNav([...entries, entry("/docs/other/", "Other")], sections)).toThrow(
      "docs: /docs/other/ isn't in a section or group",
    );
    expect(() => buildNav([...entries, entry("/docs/build/misc/x/", "X")], sections)).toThrow(
      "docs: /docs/build/misc/x/ isn't in a section or group",
    );
    expect(() => buildNav([...entries, entry("/docs/use/a/b/c/", "Deep")], sections)).toThrow(Error);
  });

  it("doesn't take a page from a section whose name starts the same", () => {
    const nav2 = buildNav(
      [entry("/docs/use/", "U"), entry("/docs/user/", "V"), entry("/docs/user/x/", "X")],
      [
        { dir: "use", label: "Use" },
        { dir: "user", label: "User" },
      ],
    );
    expect(nav2.map((s) => s.links.map((l) => l.path))).toEqual([[], ["/docs/user/x/"]]);
  });
});

describe("readingOrder and neighbours", () => {
  it("lists the reading order and each page's neighbours", () => {
    const order = readingOrder(nav);
    expect(order.map((page) => page.label)).toEqual([
      "Use",
      "Start",
      "B",
      "Charts",
      "Trading",
      "Build",
      "Language",
      "Grammar",
      "Guide",
    ]);
    expect(order[0]).toEqual({ path: "/docs/use/", label: "Use" });
    expect(neighbours(order, "/docs/use/")).toStrictEqual({ previous: undefined, next: order[1] });
    expect(neighbours(order, "/docs/build/")).toEqual({ previous: order[4], next: order[6] });
    expect(neighbours(order, "/docs/build/plugins/guide/")).toStrictEqual({
      previous: order[7],
      next: undefined,
    });
    expect(neighbours(order, "/nowhere/")).toStrictEqual({ previous: undefined, next: undefined });
  });
});
