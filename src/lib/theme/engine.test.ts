import { describe, expect, it } from "vitest";
import { engineSection, engineTheme, engineThemePair } from "./engine.ts";
import { themeIds } from "./ids.ts";
import { resolveTheme, type ResolvedTheme } from "./resolve.ts";

function expectedSection(theme: ResolvedTheme): Record<string, string> {
  return {
    "dash.grid": theme["grid-dash"],
    "color.background": theme.bg,
    "color.surface-1": theme.surface,
    "color.surface-2": theme["surface-raised"],
    "color.chrome": theme.chrome,
    "color.divider": theme.divider,
    "color.border": theme["control-border"],
    "color.scrim": theme.scrim,
    "color.text": theme.text,
    "color.text-muted": theme["text-muted"],
    "color.text-faint": theme["text-faint"],
    "color.axis-text": theme["axis-text"],
    "color.grid": theme.grid,
    "color.crosshair": theme.crosshair,
    "color.focus": theme.focus,
    "color.accent": theme.accent,
    "color.accent-hover": theme["accent-hover"],
    "color.on-accent": theme["on-accent"],
    "color.hover": theme.hover,
    "color.up": theme.up,
    "color.down": theme.down,
    "color.neutral": theme.unchanged,
    "color.candle-up-body": theme["candle-up-body"],
    "color.candle-up-border": theme["candle-up-border"],
    "color.candle-up-wick": theme["candle-up-wick"],
    "color.candle-down-body": theme["candle-down-body"],
    "color.candle-down-border": theme["candle-down-border"],
    "color.candle-down-wick": theme["candle-down-wick"],
    "color.volume-up": theme["volume-up"],
    "color.volume-down": theme["volume-down"],
    "color.last-price": theme["last-price"],
    "color.watermark": theme.watermark,
    "color.drawing": theme.drawing,
    "color.series-1": theme["series-1"],
    "color.series-2": theme["series-2"],
    "color.series-3": theme["series-3"],
    "color.series-4": theme["series-4"],
    "color.series-5": theme["series-5"],
    "color.series-6": theme["series-6"],
    "color.series-7": theme["series-7"],
    "color.series-8": theme["series-8"],
    "color.warning": theme.warning,
    "color.danger": theme.danger,
    "color.info": theme.info,
  };
}

describe("engineSection", () => {
  it("maps every chart colour role", () => {
    const achart = resolveTheme("achart", "dark");
    expect(engineSection(achart)).toEqual(expectedSection(achart));
  });

  it("turns hollow candle bodies into transparent hex", () => {
    const paper = engineSection(resolveTheme("paper", "light"));
    expect(paper["color.candle-up-body"]).toBe("#00000000");
  });
});

describe("engineTheme", () => {
  it("builds a ThemeObject with both modes and the grid dash for every site theme", () => {
    for (const id of themeIds) {
      const theme = engineTheme(id);
      expect(theme["base"]).toBe("default");
      expect(theme.light).toEqual(engineSection(resolveTheme(id, "light")));
      expect(theme.dark).toEqual(engineSection(resolveTheme(id, "dark")));
    }
    expect(engineTheme("paper").dark?.["dash.grid"]).toBe("1 3");
    expect(engineTheme("achart").light?.["dash.grid"]).toBe("none");
  });

  it("applies hollow candles and red-up overrides to both modes", () => {
    const hollow = engineTheme("graphite", { hollow: true });
    expect(hollow.dark?.["color.candle-up-body"]).toBe("#00000000");
    expect(hollow.light?.["color.candle-up-body"]).toBe("#00000000");

    const normal = engineTheme("graphite");
    const redUp = engineTheme("graphite", { redUp: true });
    expect(redUp.dark?.["color.up"]).toBe(normal.dark?.["color.down"]);
    expect(redUp.light?.["color.up"]).toBe(normal.light?.["color.down"]);
  });
});

describe("engineThemePair", () => {
  it("combines a custom light and dark resolved theme pair, keeping each mode's grid dash", () => {
    const light = resolveTheme("achart", "light");
    const dark = resolveTheme("paper", "dark");
    const theme = engineThemePair(light, dark);
    expect(theme["base"]).toBe("default");
    expect(theme.light).toEqual(engineSection(light));
    expect(theme.dark).toEqual(engineSection(dark));
    expect(theme.light?.["dash.grid"]).toBe("none");
    expect(theme.dark?.["dash.grid"]).toBe("1 3");
  });
});
