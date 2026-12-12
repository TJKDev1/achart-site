import { describe, expect, it } from "vitest";
import { contrast } from "../contrast.ts";
import { modes } from "../theme/ids.ts";
import { resolveTheme } from "../theme/resolve.ts";
import { catalogue } from "./catalogue.ts";
import { historyOf, isCode, permissionsOf, tierOf } from "./item.ts";
import { permissionLabel } from "./permissions.ts";
import { resolveItemTheme } from "./theme.ts";
import { themeItems } from "./themes.ts";
import { kinds, themeItemKeys, type CodeItem, type Release } from "./types.ts";

/** A version as one number that grows with it, while each part stays under 1000. */
const versionNumber = (v: string) => v.split(".").reduce((n, part) => n * 1000 + Number(part), 0);

/** Each release after an item's first, with the one before it. */
const pairs = catalogue.flatMap((item) =>
  item.releases.flatMap((before, i) =>
    item.releases.slice(i + 1, i + 2).map((after): [string, Release, Release] => [item.id, before, after]),
  ),
);

/** Today, as release dates write it. */
const today = new Date().toISOString().slice(0, 10);

describe("the catalogue", () => {
  it("has a few of every kind", () => {
    for (const kind of kinds)
      expect(catalogue.filter((i) => i.kind === kind).length).toBeGreaterThanOrEqual(3);
  });

  it("has unique ids that work as paths", () => {
    const ids = catalogue.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z\d]+(?:-[a-z\d]+)*$/u);
  });

  it.each(catalogue)("fills $id in", (item) => {
    for (const text of [item.name, item.author, item.summary, item.licence]) expect(text.trim()).not.toBe("");
    expect(item.summary.split(" ").length).toBeLessThanOrEqual(8);
    expect(item.source).toBeUndefined();
    expect(item.price).toBe("free");
    expect(item.releases.length).toBeGreaterThan(0);
    for (const release of item.releases) {
      expect(release.version).toMatch(/^\d+\.\d+\.\d+$/u);
      expect(new Date(release.date).toISOString().slice(0, 10)).toBe(release.date);
      expect(release.date <= today).toBe(true);
    }
  });

  it.each(pairs)("dates %s releases in order with growing versions", (_, before, after) => {
    expect(after.date > before.date).toBe(true);
    expect(versionNumber(after.version)).toBeGreaterThan(versionNumber(before.version));
  });
});

describe("the listings as published", () => {
  it("keep risky permissions to a few plugins, in the verified tier", () => {
    expect(catalogue.filter((i) => tierOf(i) === "verified").map((i) => i.id)).toEqual([
      "webhook-alerts",
      "signal-relay",
      "position-sizer",
    ]);
  });

  it("matches this listing", () => {
    expect(catalogue).toMatchSnapshot();
  });

  it("matches these permission histories", () => {
    const histories = catalogue
      .filter((item): item is CodeItem => isCode(item))
      .map((item) => [
        item.id,
        permissionsOf(item).map((p) => permissionLabel(p)),
        historyOf(item).map((row) => [
          row.version,
          row.added.map((p) => `+${permissionLabel(p)}`),
          row.removed.map((p) => `-${permissionLabel(p)}`),
        ]),
      ]);
    expect(histories).toMatchSnapshot();
  });
});

describe("theme listings", () => {
  const cases = themeItems.flatMap((item) => modes.map((mode) => [item.id, mode, item] as const));

  it.each(cases)("%s sets every colour it promises in %s", (_, mode, item) => {
    expect(Object.keys(item.colours[mode])).toEqual([...themeItemKeys]);
  });

  it.each(cases)("%s meets WCAG AA in %s", (_, mode, item) => {
    const t = resolveItemTheme(item, mode);
    for (const key of ["text", "text-muted", "axis-text"] as const) {
      expect(contrast(t[key], t.bg)).toBeGreaterThanOrEqual(4.5);
    }
    for (const key of ["up", "down", "series-1", "series-2"] as const) {
      expect(contrast(t[key], t.bg)).toBeGreaterThanOrEqual(3);
    }
  });

  it.each(cases)("%s puts its own colours over its base theme's in %s", (_, mode, item) => {
    const t = resolveItemTheme(item, mode);
    const base = resolveTheme(item.base, mode);
    expect(t.bg).toBe(item.colours[mode].bg);
    expect(t.accent).toBe(base.accent);
    expect(t["font-ui"]).toBe(base["font-ui"]);
  });

  it.each(themeItems.filter((item) => item.base === "graphite"))(
    "$id follows references to its own colours",
    (item) => {
      expect(resolveItemTheme(item, "dark")["candle-down-body"]).toBe(item.colours.dark.down);
    },
  );
});
