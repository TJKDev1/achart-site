// The CSS custom properties for every theme and mode, written at build time from the theme files.
// vite.config.ts serves the result as `virtual:achart-themes.css`, which base.ts imports, so every
// page has every theme and switching is only a change of `data-theme` on <html>.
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

export function themeDeclarations(theme: ResolvedTheme, mode: Mode): string {
  return [`color-scheme:${mode}`, ...cssKeys.map((key) => `--${key}:${theme[key]}`)].join(";");
}

export function themeStylesheet(): string {
  const blocks: string[] = [];
  for (const id of themeIds) {
    for (const mode of modes) {
      const selectors = [`:root[data-theme="${id}"][data-mode="${mode}"]`];
      // Without the bootstrap (no JavaScript), the default theme still applies, dark unless told.
      if (id === defaultTheme) {
        selectors.push(`:root:not([data-theme])[data-mode="${mode}"]`);
        if (mode === "dark") selectors.push(":root:not([data-mode])");
      }
      blocks.push(`${selectors.join(",")}{${themeDeclarations(resolveTheme(id, mode), mode)}}`);
    }
  }
  return `${blocks.join("\n")}\n`;
}
