// Turns a theme file into flat values: inherits from the theme's base, then follows every
// `{reference}` to a colour or a size. The build uses it to write the CSS custom properties
// (css.ts); the charts use it to paint canvases in the same colours.
import { isThemeId, themeFiles, type Mode, type ThemeFile, type ThemeId } from "./themes.ts";

/** Colour roles every theme sets for both modes (DESIGN-SYSTEM §3). */
export const colourKeys = [
  "bg",
  "surface",
  "surface-raised",
  "chrome",
  "divider",
  "scrim",
  "text",
  "text-muted",
  "text-faint",
  "accent",
  "accent-hover",
  "on-accent",
  "focus",
  "selection",
  "hover",
  "control-border",
  "up",
  "down",
  "unchanged",
  "volume-up",
  "volume-down",
  "grid",
  "axis-text",
  "crosshair",
  "last-price",
  "watermark",
  "drawing",
  "series-1",
  "series-2",
  "series-3",
  "series-4",
  "series-5",
  "series-6",
  "series-7",
  "series-8",
  "warning",
  "danger",
  "info",
  "shadow-raised",
] as const;

/** Design tokens the site reads. */
export const tokenKeys = [
  "font-ui",
  "font-mono",
  "font-readout",
  "font-axis",
  "price-readout",
  "price-readout-weight",
  "radius-control",
  "radius-panel",
  "radius-popover",
  "candle-up-body",
  "candle-up-border",
  "candle-up-wick",
  "candle-down-body",
  "candle-down-border",
  "candle-down-wick",
  "candle-width",
  "grid-dash",
  "heading-rule",
  "heading-rule-color",
] as const;

export type ThemeKey = (typeof colourKeys)[number] | (typeof tokenKeys)[number] | "teal";

/** Every value of one theme in one mode, references resolved. */
export type ResolvedTheme = Readonly<Record<ThemeKey, string>>;

export interface Look {
  /** Hollow up candles, whatever the theme says. */
  hollow?: boolean;
  /** Swap the up and down colours, as markets in East Asia read them. */
  redUp?: boolean;
}

/** The logo's teal (DESIGN-SYSTEM §6). It isn't a theme role: the brand keeps it in every theme. */
export const brandTeal: Readonly<Record<Mode, string>> = { dark: "#2EB5CC", light: "#0B7285" };

function chain(id: ThemeId): ThemeFile[] {
  const file = themeFiles[id];
  if (file.base === null) return [file];
  // Stryker disable next-line all: unreachable, a test checks that every theme builds on a known one
  if (!isThemeId(file.base)) throw new Error(`${id} builds on an unknown theme: ${file.base}`);
  return [...chain(file.base), file];
}

function merged(layers: ReadonlyArray<Readonly<Record<string, string>>>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const layer of layers) Object.assign(out, layer);
  return out;
}

/** A theme's tokens as written, after inheritance but before references are followed. */
export function rawTokens(id: ThemeId): Record<string, string> {
  return merged(chain(id).map((file) => file.tokens));
}

/** A theme's colours for one mode as written, after inheritance. */
export function rawColours(id: ThemeId, mode: Mode): Record<string, string> {
  return merged(chain(id).map((file) => file[mode]));
}

/** `values[key]`, following `{other-key}` references. */
export function follow(values: Readonly<Record<string, string>>, key: string): string {
  let value = values[key];
  for (let hops = 0; ; hops++) {
    if (value === undefined) throw new Error(`no value for ${key}`);
    if (!/^\{[\w-]+\}$/u.test(value)) return value;
    if (hops === 8) throw new Error(`${key} refers in a circle`);
    value = values[value.slice(1, -1)];
  }
}

// Stryker disable all: a type guard only; follow() has already thrown for any missing value
const themeKeys: readonly ThemeKey[] = [...colourKeys, ...tokenKeys, "teal"];

function isResolved(values: Partial<Record<ThemeKey, string>>): values is Record<ThemeKey, string> {
  return themeKeys.every((key) => values[key] !== undefined);
}
// Stryker restore all

export function resolveTheme(id: ThemeId, mode: Mode, look: Look = {}): ResolvedTheme {
  const all = { ...rawColours(id, mode), ...rawTokens(id) };
  const out: Partial<Record<ThemeKey, string>> = { teal: brandTeal[mode] };
  for (const key of [...colourKeys, ...tokenKeys]) out[key] = follow(all, key);
  // Stryker disable next-line all: a type guard only, as above
  if (!isResolved(out)) throw new Error(`${id} ${mode} is missing a value`);
  if (look.redUp === true) {
    const swap = (a: ThemeKey, b: ThemeKey) => {
      [out[a], out[b]] = [out[b], out[a]];
    };
    swap("up", "down");
    swap("volume-up", "volume-down");
    for (const part of ["body", "border", "wick"] as const) swap(`candle-up-${part}`, `candle-down-${part}`);
  }
  if (look.hollow === true) out["candle-up-body"] = "none";
  return out;
}
