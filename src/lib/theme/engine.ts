// Turns a site theme (src/lib/theme/resolve.ts) into a ThemeObject for the engine's web package
// (ADR 0060, ADR 0061). Once achart-app moves its themes to .toml files, the site will import
// those files directly with Vite's ?raw instead.
import type { ThemeObject, ThemeSection } from "achart";
import type { ThemeId } from "./ids.ts";
import { resolveTheme, type Look, type ResolvedTheme, type ThemeKey } from "./resolve.ts";

/** A site theme with both light and dark modes, ready for `createChart` or `setTheme`. */
export function engineTheme(id: ThemeId, look?: Look): ThemeObject {
  return engineThemePair(resolveTheme(id, "light", look), resolveTheme(id, "dark", look));
}

/** A ThemeObject built from a light and dark ResolvedTheme pair (e.g. a marketplace theme). */
export function engineThemePair(light: ResolvedTheme, dark: ResolvedTheme): ThemeObject {
  return {
    base: "default",
    light: engineSection(light),
    dark: engineSection(dark),
  };
}

/** One mode's tokens for the engine's theme object. */
export function engineSection(theme: ResolvedTheme): ThemeSection {
  const section: ThemeSection = { "dash.grid": theme["grid-dash"] };
  for (const [from, to] of colourMap) section[to] = colourValue(theme[from]);
  return section;
}

/** Hollow candle bodies are written `"none"` in the JSON themes and transparent hex in the engine. */
function colourValue(value: string): string {
  return value === "none" ? "#00000000" : value;
}

/** Site colour key to engine token name (ADR 0061). */
const colourMap: ReadonlyArray<readonly [ThemeKey, string]> = [
  ["bg", "color.background"],
  ["surface", "color.surface-1"],
  ["surface-raised", "color.surface-2"],
  ["chrome", "color.chrome"],
  ["divider", "color.divider"],
  ["control-border", "color.border"],
  ["scrim", "color.scrim"],
  ["text", "color.text"],
  ["text-muted", "color.text-muted"],
  ["text-faint", "color.text-faint"],
  ["axis-text", "color.axis-text"],
  ["grid", "color.grid"],
  ["crosshair", "color.crosshair"],
  ["focus", "color.focus"],
  ["accent", "color.accent"],
  ["accent-hover", "color.accent-hover"],
  ["on-accent", "color.on-accent"],
  ["hover", "color.hover"],
  ["up", "color.up"],
  ["down", "color.down"],
  ["unchanged", "color.neutral"],
  ["candle-up-body", "color.candle-up-body"],
  ["candle-up-border", "color.candle-up-border"],
  ["candle-up-wick", "color.candle-up-wick"],
  ["candle-down-body", "color.candle-down-body"],
  ["candle-down-border", "color.candle-down-border"],
  ["candle-down-wick", "color.candle-down-wick"],
  ["volume-up", "color.volume-up"],
  ["volume-down", "color.volume-down"],
  ["last-price", "color.last-price"],
  ["watermark", "color.watermark"],
  ["drawing", "color.drawing"],
  ["series-1", "color.series-1"],
  ["series-2", "color.series-2"],
  ["series-3", "color.series-3"],
  ["series-4", "color.series-4"],
  ["series-5", "color.series-5"],
  ["series-6", "color.series-6"],
  ["series-7", "color.series-7"],
  ["series-8", "color.series-8"],
  ["warning", "color.warning"],
  ["danger", "color.danger"],
  ["info", "color.info"],
];
