// A theme listing's colours, resolved the way the app resolves a theme file: its base theme,
// then its own colours on top, then every `{reference}` followed. Theme cards and the theme item
// page draw in these, whatever the site's own theme.
import {
  colourKeys,
  follow,
  rawColours,
  rawTokens,
  resolveTheme,
  tokenKeys,
  type ResolvedTheme,
} from "../theme/resolve.ts";
import type { Mode } from "../theme/ids.ts";
import type { ThemeItem } from "./types.ts";

export function resolveItemTheme(item: ThemeItem, mode: Mode): ResolvedTheme {
  const all = { ...rawColours(item.base, mode), ...item.colours[mode], ...rawTokens(item.base) };
  const own = Object.fromEntries([...colourKeys, ...tokenKeys].map((key) => [key, follow(all, key)]));
  return { ...resolveTheme(item.base, mode), ...own };
}
