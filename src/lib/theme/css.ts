// The CSS custom properties for every theme and mode, written at build time from the theme files.
// vite.config.ts serves the result as `virtual:achart-themes.css`, which base.ts imports, so every
// page has every theme and switching is only a change of `data-theme` on <html>.
import { legible } from "../contrast.ts";
import { resolveTheme, colourKeys, type ResolvedTheme, type ThemeKey } from "./resolve.ts";
import { defaultTheme, modes, themeIds, type Mode } from "./themes.ts";

/** The values that become `--name` custom properties. */
export const cssKeys: readonly ThemeKey[] = [
  ...colourKeys,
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
];

/**
 * Colours for code highlighting: the theme's first two series colours, moved toward its text
 * where they'd read below AA on the page or a panel (some light themes' series are made for
 * lines, not text).
 */
export function codeColours(theme: ResolvedTheme): { "code-1": string; "code-2": string } {
  const grounds = [theme.bg, theme.surface];
  return {
    "code-1": legible(theme["series-1"], theme.text, grounds),
    "code-2": legible(theme["series-2"], theme.text, grounds),
  };
}

export function themeDeclarations(theme: ResolvedTheme, mode: Mode): string {
  const code = Object.entries(codeColours(theme)).map(([key, value]) => `--${key}:${value}`);
  return [`color-scheme:${mode}`, ...cssKeys.map((key) => `--${key}:${theme[key]}`), ...code].join(";");
}

export function themeStylesheet(): string {
  const blocks: string[] = [];
  for (const id of themeIds) {
    for (const mode of modes) {
      const selectors = [`:root[data-theme="${id}"][data-mode="${mode}"]`];
      // Without the bootstrap (no JavaScript), the default theme still applies, in the system's
      // mode: dark here, light from the media query below.
      if (id === defaultTheme) {
        selectors.push(`:root:not([data-theme])[data-mode="${mode}"]`);
        if (mode === "dark") selectors.push(":root:not([data-mode])");
      }
      blocks.push(`${selectors.join(",")}{${themeDeclarations(resolveTheme(id, mode), mode)}}`);
    }
  }
  const light = themeDeclarations(resolveTheme(defaultTheme, "light"), "light");
  blocks.push(`@media (prefers-color-scheme:light){:root:not([data-mode]){${light}}}`);
  return `${blocks.join("\n")}\n`;
}
