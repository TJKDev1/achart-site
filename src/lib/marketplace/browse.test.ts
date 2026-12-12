import { describe, expect, it } from "vitest";
import {
  browse,
  defaultFilter,
  filterSearch,
  kindCounts,
  matches,
  parseFilter,
  shownLabel,
  withRuns,
  type Filter,
} from "./browse.ts";
import type { Item, LayoutItem, PluginItem } from "./types.ts";

const layout = (id: string, name: string, date: string, extra: Partial<LayoutItem> = {}): LayoutItem => ({
  id,
  kind: "layout",
  name,
  author: "lena",
  summary: "Four charts",
  licence: "CC0-1.0",
  price: "free",
  rows: ["a"],
  cells: [["a", "Chart"]],
  releases: [
    { version: "1.0.0", date },
    { version: "2.0.0", date: "2026-12-31" },
  ],
  ...extra,
});

const plugin = (id: string, name: string, date: string): PluginItem => ({
  id,
  kind: "plugin",
  name,
  author: "mira",
  summary: "Sends alerts",
  licence: "MIT",
  price: "free",
  role: "sink",
  plugin: `community.${id}`,
  releases: [{ version: "1.0.0", date, permissions: [] }],
});

const items: Item[] = [
  plugin("hooks", "Webhooks", "2026-03-01"),
  layout("grid", "grid", "2026-01-01"),
  layout("alpha", "Alpha", "2026-03-01"),
  plugin("zed", "Zed", "2026-02-01"),
];

const ids = (filter: Partial<Filter>) => browse(items, { ...defaultFilter, ...filter }).map((i) => i.id);

describe("matches", () => {
  const item = layout("x", "Tape reader", "2026-01-01", { author: "j.mbeki", summary: "Order book" });

  it("finds every word in the name, author, kind or summary", () => {
    expect(matches(item, "")).toBe(true);
    expect(matches(item, "  TAPE  ")).toBe(true);
    expect(matches(item, "mbeki layout")).toBe(true);
    expect(matches(item, "book reader")).toBe(true);
  });

  it("splits words on any white space", () => {
    expect(matches(item, "tape\treader")).toBe(true);
    expect(matches(item, "tape\u00A0reader")).toBe(true);
    expect(matches(item, "\ttape\n")).toBe(true);
  });

  it("needs every word", () => {
    expect(matches(item, "tape plugin")).toBe(false);
    expect(matches(item, "debar")).toBe(false);
    expect(matches(item, "readerj.mbeki")).toBe(false);
  });
});

describe("browse", () => {
  it("orders by name, ignoring case", () => {
    expect(ids({})).toEqual(["alpha", "grid", "hooks", "zed"]);
  });

  it("orders by newest first release, then by name", () => {
    expect(ids({ order: "newest" })).toEqual(["alpha", "hooks", "zed", "grid"]);
  });

  it("filters by kind", () => {
    expect(ids({ kind: "plugin" })).toEqual(["hooks", "zed"]);
  });

  it("filters by data or code", () => {
    expect(ids({ runs: "data" })).toEqual(["alpha", "grid"]);
    expect(ids({ runs: "code" })).toEqual(["hooks", "zed"]);
  });

  it("filters by search", () => {
    expect(ids({ query: "mira" })).toEqual(["hooks", "zed"]);
    expect(ids({ query: "zed", kind: "plugin", runs: "code" })).toEqual(["zed"]);
    expect(ids({ query: "zed", kind: "layout" })).toEqual([]);
  });

  it("leaves the list it was given alone", () => {
    const before = items.map((i) => i.id);
    browse(items, { ...defaultFilter, order: "newest" });
    expect(items.map((i) => i.id)).toEqual(before);
  });
});

describe("kindCounts", () => {
  it("counts each kind under the other filters", () => {
    expect(kindCounts(items, { ...defaultFilter, kind: "plugin" })).toEqual({
      all: 4,
      theme: 0,
      preset: 0,
      layout: 2,
      "study-set": 0,
      script: 0,
      plugin: 2,
    });
    expect(kindCounts(items, { ...defaultFilter, query: "alpha" }).layout).toBe(1);
    expect(kindCounts(items, { ...defaultFilter, runs: "code" }).all).toBe(2);
  });
});

describe("shownLabel", () => {
  it("counts the listings shown", () => {
    expect(shownLabel(0)).toBe("Nothing matches");
    expect(shownLabel(1)).toBe("1 listing");
    expect(shownLabel(2)).toBe("2 listings");
    expect(shownLabel(24)).toBe("24 listings");
  });
});

describe("withRuns", () => {
  it("sets data or code with no kind chosen", () => {
    expect(withRuns(defaultFilter, "data")).toEqual({ ...defaultFilter, runs: "data" });
  });

  it("keeps a kind that fits", () => {
    expect(withRuns({ ...defaultFilter, kind: "plugin" }, "code").kind).toBe("plugin");
    expect(withRuns({ ...defaultFilter, kind: "theme" }, "data")).toEqual({
      ...defaultFilter,
      kind: "theme",
      runs: "data",
    });
    expect(withRuns({ ...defaultFilter, kind: "theme" }, "all").kind).toBe("theme");
    expect(withRuns({ ...defaultFilter, kind: "plugin", runs: "code" }, "all")).toEqual({
      ...defaultFilter,
      kind: "plugin",
    });
  });

  it("drops a kind that doesn't", () => {
    expect(withRuns({ ...defaultFilter, kind: "plugin" }, "data")).toEqual({
      ...defaultFilter,
      runs: "data",
    });
    expect(withRuns({ ...defaultFilter, kind: "theme" }, "code").kind).toBe("all");
  });
});

describe("the query string", () => {
  it("reads a filter", () => {
    expect(parseFilter("?kind=study-set&runs=data&q=vwap&order=newest")).toEqual({
      kind: "study-set",
      runs: "data",
      query: "vwap",
      order: "newest",
    });
    expect(parseFilter("?runs=code").runs).toBe("code");
  });

  it("drops a kind that data or code rules out", () => {
    expect(parseFilter("?kind=plugin&runs=data")).toEqual({ ...defaultFilter, runs: "data" });
    expect(parseFilter("?kind=theme&runs=code")).toEqual({ ...defaultFilter, runs: "code" });
    expect(parseFilter("?kind=theme&runs=data").kind).toBe("theme");
  });

  it("falls back to the defaults", () => {
    expect(parseFilter("")).toEqual(defaultFilter);
    expect(parseFilter("?kind=nope&runs=x&order=popular")).toEqual(defaultFilter);
  });

  it("writes only what isn't default", () => {
    expect(filterSearch(defaultFilter)).toBe("");
    expect(filterSearch({ ...defaultFilter, query: "   " })).toBe("");
    expect(filterSearch({ kind: "plugin", runs: "code", query: " alerts ", order: "newest" })).toBe(
      "?kind=plugin&runs=code&q=alerts&order=newest",
    );
  });

  it("reads back what it writes", () => {
    const filter: Filter = { kind: "theme", runs: "data", query: "warm paper", order: "newest" };
    expect(parseFilter(filterSearch(filter))).toEqual(filter);
  });
});
