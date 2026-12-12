// Facts about one listing that the cards and the item page show: what kind it is, whether it
// runs code, its trust tier, its current permissions and its release history.
import type { CodeItem, Item, Kind, Release } from "./types.ts";
import { changes, isRisky, permissionLabel, type Changes, type Permission } from "./permissions.ts";

const names: Readonly<Record<Kind, readonly [one: string, many: string]>> = {
  theme: ["Theme", "Themes"],
  preset: ["Preset", "Presets"],
  layout: ["Layout", "Layouts"],
  "study-set": ["Study set", "Study sets"],
  script: ["Script", "Scripts"],
  plugin: ["Plugin", "Plugins"],
};

export function kindName(kind: Kind, plural = false): string {
  return names[kind][plural ? 1 : 0];
}

/** Scripts and plugins run code; themes, presets, layouts and study sets are data. */
export function runsCode(kind: Kind): boolean {
  return kind === "script" || kind === "plugin";
}

export function isCode(item: Item): item is CodeItem {
  return runsCode(item.kind);
}

/** The newest release; every item has at least one, oldest first. */
export function latest<R extends Release>(releases: readonly R[]): R {
  const last = releases.at(-1);
  if (last === undefined) throw new Error("an item without releases");
  return last;
}

/** The date of the first release. */
export function published(item: Item): string {
  return item.releases[0]?.date ?? "";
}

export function permissionsOf(item: Item): readonly Permission[] {
  return isCode(item) ? latest(item.releases).permissions : [];
}

/**
 * Data items never run code. Code is signed, and code that asks for live orders, secrets or wide
 * network access is in the verified tier (VISION §7).
 */
export type Tier = "data" | "signed" | "verified";

export function tierOf(item: Item): Tier {
  if (!isCode(item)) return "data";
  return permissionsOf(item).some((p) => isRisky(p)) ? "verified" : "signed";
}

export interface HistoryRow extends Changes {
  version: string;
  date: string;
}

/** A code item's releases, newest first, each with what it changed in the permissions. */
export function historyOf(item: CodeItem): HistoryRow[] {
  return item.releases
    .map((release, i) => ({
      version: release.version,
      date: release.date,
      ...changes(item.releases[i - 1]?.permissions ?? [], release.permissions),
    }))
    .toReversed();
}

/** A code item's current permissions, each with the release that last added it. */
export function permissionRows(item: CodeItem): Array<{ permission: Permission; since: string }> {
  const history = historyOf(item);
  return latest(item.releases).permissions.map((permission) => {
    const label = permissionLabel(permission);
    const added = history.find((row) => row.added.some((p) => permissionLabel(p) === label));
    // Stryker disable next-line StringLiteral,OptionalChaining: unreachable, a permission was added by some release
    return { permission, since: added?.version ?? "" };
  });
}
