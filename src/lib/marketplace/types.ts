// What a marketplace listing holds. The listings are in catalogue.ts and the files it gathers.
import type { ChartFeatures } from "../chart/features.ts";
import type { Mode, ThemeId } from "../theme/ids.ts";
import type { Permission, Role } from "./permissions.ts";

export type Kind = "theme" | "preset" | "layout" | "study-set" | "script" | "plugin";

/** In the order the filters list them: data kinds first, then code. */
export const kinds: readonly Kind[] = ["theme", "preset", "layout", "study-set", "script", "plugin"];

export interface Release {
  version: string;
  /** `YYYY-MM-DD`. */
  date: string;
}

interface CodeRelease extends Release {
  permissions: readonly Permission[];
}

/** Every listing is free. Paid listings (VISION §7, step 4) would add a variant here. */
export type Price = "free";

/** What an item draws on a chart, for its previews. `orders` draws the sample bracket order. */
export type Draws = Omit<ChartFeatures, "orders" | "cut"> & { orders?: boolean };

interface Common {
  /** The item page's path segment. */
  id: string;
  name: string;
  author: string;
  /** One short line. */
  summary: string;
  licence: string;
  /** The listing's source repository. Sample listings have none. */
  source?: string;
  price: Price;
}

/** The colours a theme item sets over its base theme. */
export const themeItemKeys = [
  "bg",
  "surface",
  "divider",
  "grid",
  "text",
  "text-muted",
  "axis-text",
  "up",
  "down",
  "volume-up",
  "volume-down",
  "series-1",
  "series-2",
] as const;
type ThemeItemColours = Readonly<Record<(typeof themeItemKeys)[number], string>>;

export interface ThemeItem extends Common {
  kind: "theme";
  base: ThemeId;
  colours: Readonly<Record<Mode, ThemeItemColours>>;
  releases: readonly Release[];
}

export interface PresetItem extends Common {
  kind: "preset";
  /** The plugin the preset sets up. */
  study: string;
  settings: ReadonlyArray<readonly [string, string]>;
  draws: Draws;
  releases: readonly Release[];
}

export interface LayoutItem extends Common {
  kind: "layout";
  /** CSS grid areas, one string per row. */
  rows: readonly string[];
  cells: ReadonlyArray<readonly [area: string, label: string]>;
  releases: readonly Release[];
}

export interface StudySetItem extends Common {
  kind: "study-set";
  studies: readonly string[];
  draws: Draws;
  releases: readonly Release[];
}

interface ScriptItem extends Common {
  kind: "script";
  role: Role;
  /** An excerpt, marked up for `highlight` in src/lib/code.ts. */
  code: string;
  draws: Draws;
  releases: readonly CodeRelease[];
}

export interface PluginItem extends Common {
  kind: "plugin";
  role: Role;
  /** The manifest id. */
  plugin: string;
  draws?: Draws;
  releases: readonly CodeRelease[];
}

type DataItem = ThemeItem | PresetItem | LayoutItem | StudySetItem;
export type CodeItem = ScriptItem | PluginItem;
export type Item = DataItem | CodeItem;
