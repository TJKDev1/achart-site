// Theme ids and modes without the theme files, for code that only needs the names (every page's
// base script, the inline bootstrap).

export type Mode = "dark" | "light";
export const modes: readonly Mode[] = ["dark", "light"];

/** Every theme, in the order the switchers list them. One file each in src/themes. */
export const themeIds = ["achart", "graphite", "paper", "slate", "stone", "swiss"] as const;
export type ThemeId = (typeof themeIds)[number];
export const defaultTheme: ThemeId = "achart";

export function isThemeId(value: unknown): value is ThemeId {
  return (themeIds as readonly unknown[]).includes(value);
}

export function isMode(value: unknown): value is Mode {
  return value === "dark" || value === "light";
}

/**
 * The theme and mode a URL hash asks for: `#light`, `#dark`, a theme id, or both joined by `-` or
 * `,` (`#paper-light`). The inline bootstrap reads the hash the same way (bootstrap.ts).
 */
export function hashChoice(hash: string): { theme?: ThemeId; mode?: Mode } {
  const choice: { theme?: ThemeId; mode?: Mode } = {};
  for (const part of hash.replace(/^#/u, "").split(/[-,]/u)) {
    if (isMode(part)) choice.mode = part;
    else if (isThemeId(part)) choice.theme = part;
  }
  return choice;
}

/** Where the visitor's choices are kept, in localStorage. */
export const themeStorageKey = "achart-theme";
export const modeStorageKey = "achart-mode";
