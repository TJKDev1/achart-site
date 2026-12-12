import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { contrast } from "../contrast.ts";
import { themeBootstrap } from "./bootstrap.ts";
import { cssKeys, themeDeclarations, themeStylesheet } from "./css.ts";
import { hashChoice, isMode, isThemeId, modeStorageKey, themeStorageKey } from "./ids.ts";
import {
  brandTeal,
  follow,
  rawColours,
  rawTokens,
  resolveTheme,
  tokenKeys,
  type ThemeKey,
} from "./resolve.ts";
import { defaultTheme, modes, themeIds, themeName } from "./themes.ts";

describe("ids", () => {
  it("know the themes and modes", () => {
    expect(themeIds).toEqual(["achart", "graphite", "paper", "slate", "stone", "swiss"]);
    expect(modes).toEqual(["dark", "light"]);
    expect(defaultTheme).toBe("achart");
    for (const id of themeIds) expect(isThemeId(id)).toBe(true);
    for (const value of ["", "Paper", "dark", 3, undefined]) expect(isThemeId(value)).toBe(false);
    expect(isMode("dark")).toBe(true);
    expect(isMode("light")).toBe(true);
    for (const value of ["", "Dark", "achart", null]) expect(isMode(value)).toBe(false);
  });

  it("keep the visitor's choices under fixed keys", () => {
    expect(themeStorageKey).toBe("achart-theme");
    expect(modeStorageKey).toBe("achart-mode");
  });

  it("read a theme and a mode from the hash", () => {
    expect(hashChoice("")).toEqual({});
    expect(hashChoice("#light")).toEqual({ mode: "light" });
    expect(hashChoice("dark")).toEqual({ mode: "dark" });
    expect(hashChoice("#paper")).toEqual({ theme: "paper" });
    expect(hashChoice("#paper-light")).toEqual({ theme: "paper", mode: "light" });
    expect(hashChoice("#dark,swiss")).toEqual({ theme: "swiss", mode: "dark" });
    expect(hashChoice("#charting")).toEqual({});
    expect(hashChoice("##light")).toEqual({});
    expect(hashChoice("light#")).toEqual({});
    expect(hashChoice("#x#light")).toEqual({});
  });

  it("build on known themes", () => {
    for (const id of themeIds) expect(rawTokens(id)["font-ui"]).toMatch(/Inter/u);
  });

  it("name every theme", () => {
    expect(themeIds.map((id) => themeName(id))).toEqual([
      "AChart",
      "Graphite",
      "Paper",
      "Slate",
      "Stone",
      "Swiss",
    ]);
  });
});

describe("follow", () => {
  const values = {
    a: "#fff",
    b: "{a}",
    c: "{b}",
    "two-part": "{c}",
    d: "x{a}",
    e: "{a}x",
    f: "{}",
    g: "{ab}",
    ab: "1",
  };

  it("returns plain values", () => {
    expect(follow(values, "a")).toBe("#fff");
    expect(follow(values, "d")).toBe("x{a}");
    expect(follow(values, "e")).toBe("{a}x");
    expect(follow(values, "f")).toBe("{}");
  });

  it("follows references, however long the chain", () => {
    expect(follow(values, "b")).toBe("#fff");
    expect(follow(values, "two-part")).toBe("#fff");
    expect(follow({ ...values, h: "{two-part}" }, "h")).toBe("#fff");
    expect(follow(values, "g")).toBe("1");
  });

  it("allows eight hops and no more", () => {
    const chain: Record<string, string> = { k0: "end" };
    for (let i = 1; i <= 9; i++) chain[`k${i}`] = `{k${i - 1}}`;
    expect(follow(chain, "k8")).toBe("end");
    expect(() => follow(chain, "k9")).toThrow("k9 refers in a circle");
  });

  it("rejects circles and gaps", () => {
    expect(() => follow({ a: "{b}", b: "{a}" }, "a")).toThrow("a refers in a circle");
    expect(() => follow({ a: "{nope}" }, "a")).toThrow("no value for a");
    expect(() => follow({}, "a")).toThrow("no value for a");
  });
});

describe("resolveTheme", () => {
  it("inherits from the base theme", () => {
    expect(rawTokens("paper")["radius-panel"]).toBe("4px");
    expect(rawTokens("achart")["radius-panel"]).toBe("8px");
    expect(rawTokens("achart")["candle-up-body"]).toBe("{up}");
    expect(rawColours("achart", "dark")["bg"]).toBe("#091619");
    expect(rawColours("achart", "light")["bg"]).toBe("#F3F9FA");
    expect(rawColours("graphite", "dark")["bg"]).toBe("#121212");
  });

  it("follows references to colours", () => {
    const t = resolveTheme("achart", "dark");
    expect(t.bg).toBe("#091619");
    expect(t["candle-up-body"]).toBe(t.up);
    expect(t["candle-down-wick"]).toBe(t.down);
    expect(t["heading-rule-color"]).toBe(t.divider);
    expect(t["font-readout"]).toBe(t["font-ui"]);
    expect(t.teal).toBe("#2EB5CC");
    expect(resolveTheme("achart", "light").teal).toBe("#0B7285");
    expect(brandTeal).toEqual({ dark: "#2EB5CC", light: "#0B7285" });
    expect(resolveTheme("paper", "light")["candle-up-body"]).toBe("none");
  });
});

describe("resolveTheme with a look", () => {
  it("swaps every market colour for red up", () => {
    const plain = resolveTheme("achart", "dark");
    const red = resolveTheme("achart", "dark", { redUp: true });
    const pairs: Array<[ThemeKey, ThemeKey]> = [
      ["up", "down"],
      ["volume-up", "volume-down"],
      ["candle-up-body", "candle-down-body"],
      ["candle-up-border", "candle-down-border"],
      ["candle-up-wick", "candle-down-wick"],
    ];
    for (const [a, b] of pairs) {
      expect(red[a]).toBe(plain[b]);
      expect(red[b]).toBe(plain[a]);
    }
    expect(red.bg).toBe(plain.bg);
    expect(resolveTheme("achart", "dark", { redUp: false })).toEqual(plain);
  });

  it("hollows the up candles on request", () => {
    expect(resolveTheme("achart", "dark", { hollow: true })["candle-up-body"]).toBe("none");
    expect(resolveTheme("achart", "dark", { hollow: false })["candle-up-body"]).toBe("#56CF78");
    expect(resolveTheme("achart", "dark", { hollow: true, redUp: true })["candle-down-body"]).toBe("#56CF78");
  });

  it("resolves every token in every theme", () => {
    for (const id of themeIds) {
      for (const mode of modes) {
        const t = resolveTheme(id, mode);
        for (const key of tokenKeys) expect(t[key]).not.toMatch(/^\{/u);
      }
    }
  });
});

// DESIGN-SYSTEM §4: WCAG AA in every theme and mode. Text roles the site writes in, on the
// page and on panels: 4.5. Lines and control edges: 3.
const hex = (colour: string) => colour.slice(0, 7);

describe("contrast", () => {
  for (const id of themeIds) {
    for (const mode of modes) {
      it(`meets AA in ${id} ${mode}`, () => {
        const t = resolveTheme(id, mode);
        for (const ground of [t.bg, t.surface]) {
          for (const ink of [
            t.text,
            t["text-muted"],
            t["text-faint"],
            t.up,
            t.down,
            t.teal,
            t["axis-text"],
          ]) {
            expect(contrast(hex(ink), hex(ground))).toBeGreaterThanOrEqual(4.5);
          }
          expect(contrast(hex(t["control-border"]), hex(ground))).toBeGreaterThanOrEqual(3);
        }
        expect(contrast(hex(t["on-accent"]), hex(t.accent))).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});

describe("css", () => {
  const sheet = themeStylesheet();

  it("writes one block per theme and mode", () => {
    const blocks = sheet.split("\n");
    expect(blocks).toHaveLength(13);
    expect(blocks.at(-1)).toBe("");
    expect(blocks[2]).toMatch(
      /^:root\[data-theme="graphite"\]\[data-mode="dark"\]\{color-scheme:dark;--bg:#121212;/u,
    );
    expect(blocks[3]).toMatch(/^:root\[data-theme="graphite"\]\[data-mode="light"\]\{color-scheme:light;/u);
  });

  it("makes AChart the default, dark without a mode", () => {
    expect(
      sheet.startsWith(
        ':root[data-theme="achart"][data-mode="dark"],:root:not([data-theme])[data-mode="dark"],:root:not([data-mode]){',
      ),
    ).toBe(true);
    expect(sheet).toContain(
      '\n:root[data-theme="achart"][data-mode="light"],:root:not([data-theme])[data-mode="light"]{',
    );
  });

  it("declares every listed property", () => {
    const declarations = themeDeclarations(resolveTheme("paper", "light"), "light");
    expect(declarations.startsWith("color-scheme:light;--bg:#F8F4EA;")).toBe(true);
    expect(declarations.split(";")).toHaveLength(cssKeys.length + 1);
    for (const key of [
      "teal",
      "font-readout",
      "font-axis",
      "price-readout",
      "price-readout-weight",
      "radius-control",
      "radius-panel",
      "radius-popover",
      "heading-rule",
      "heading-rule-color",
    ]) {
      expect(cssKeys).toContain(key);
    }
    expect(declarations).toContain("--heading-rule-color:#1A1814");
    expect(declarations).toContain("--radius-panel:4px");
  });
});

interface Run {
  hash?: string;
  stored?: Record<string, string>;
  light?: boolean;
  storageFails?: boolean;
}

// Runs the inline script against a stand-in page and returns what it set on <html>.
function run({ hash = "", stored = {}, light = false, storageFails = false }: Run): DOMStringMap {
  const dataset: DOMStringMap = {};
  const storage = {
    getItem: (key: string) => {
      if (storageFails) throw new Error("storage is off");
      return stored[key] ?? null;
    },
  };
  const page = {
    document: { documentElement: { dataset } },
    localStorage: storage,
    location: { hash },
    matchMedia: (query: string) => ({ matches: light && query === "(prefers-color-scheme: light)" }),
  };
  runInNewContext(themeBootstrap(), page);
  return dataset;
}

describe("bootstrap", () => {
  it("falls back to the default theme and the system mode", () => {
    expect(run({})).toEqual({ theme: "achart", mode: "dark" });
    expect(run({ light: true })).toEqual({ theme: "achart", mode: "light" });
  });

  it("uses the saved choice", () => {
    expect(run({ stored: { "achart-theme": "swiss", "achart-mode": "light" } })).toEqual({
      theme: "swiss",
      mode: "light",
    });
    expect(run({ stored: { "achart-theme": "nope", "achart-mode": "grey" }, light: true })).toEqual({
      theme: "achart",
      mode: "light",
    });
  });
});

describe("bootstrap with a hash or without storage", () => {
  it("lets the hash override the saved choice", () => {
    const stored = { "achart-theme": "swiss", "achart-mode": "light" };
    expect(run({ hash: "#paper-dark", stored })).toEqual({ theme: "paper", mode: "dark" });
    expect(run({ hash: "#dark", stored })).toEqual({ theme: "swiss", mode: "dark" });
  });

  it("works without storage", () => {
    expect(run({ storageFails: true, hash: "#slate" })).toEqual({ theme: "slate", mode: "dark" });
  });
});
