// The app's theme files (copied by `pnpm sync-brand`), as typed data. Safe to import anywhere:
// the build, the dev server and the browser.
import achart from "../../themes/achart.json" with { type: "json" };
import graphite from "../../themes/graphite.json" with { type: "json" };
import paper from "../../themes/paper.json" with { type: "json" };
import slate from "../../themes/slate.json" with { type: "json" };
import stone from "../../themes/stone.json" with { type: "json" };
import swiss from "../../themes/swiss.json" with { type: "json" };
import type { ThemeId } from "./ids.ts";

export * from "./ids.ts";

export interface ThemeFile {
  name: string;
  /** The theme this one builds on; everything it leaves out comes from there. */
  base: string | null;
  tokens: Readonly<Record<string, string>>;
  dark: Readonly<Record<string, string>>;
  light: Readonly<Record<string, string>>;
}

export const themeFiles: Readonly<Record<ThemeId, ThemeFile>> = {
  achart,
  graphite,
  paper,
  slate,
  stone,
  swiss,
};

export function themeName(id: ThemeId): string {
  return themeFiles[id].name;
}
