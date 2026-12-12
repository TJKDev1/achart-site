import { describe, expect, it } from "vitest";
import { catalogue } from "./catalogue.ts";
import { kinds, type Item, type PluginItem } from "./types.ts";
import {
  historyOf,
  permissionRows,
  isCode,
  kindName,
  latest,
  permissionsOf,
  published,
  runsCode,
  tierOf,
} from "./item.ts";

const find = (id: string): Item => {
  const item = catalogue.find((i) => i.id === id);
  if (item === undefined) throw new Error(`no ${id}`);
  return item;
};

const plugin = (releases: PluginItem["releases"]): PluginItem => ({
  id: "p",
  kind: "plugin",
  name: "P",
  author: "a",
  summary: "s",
  licence: "MIT",
  source: "https://example.org/a/p",
  price: "free",
  role: "sink",
  plugin: "community.p",
  releases,
});

describe("kinds", () => {
  it("have names", () => {
    expect(kinds.map((k) => kindName(k))).toEqual([
      "Theme",
      "Preset",
      "Layout",
      "Study set",
      "Script",
      "Plugin",
    ]);
    expect(kinds.map((k) => kindName(k, true))).toEqual([
      "Themes",
      "Presets",
      "Layouts",
      "Study sets",
      "Scripts",
      "Plugins",
    ]);
  });

  it("run code only for scripts and plugins", () => {
    expect(kinds.filter((k) => runsCode(k))).toEqual(["script", "plugin"]);
    expect(isCode(find("harbor"))).toBe(false);
    expect(isCode(find("ema-cross"))).toBe(true);
  });
});

describe("releases", () => {
  it("give the latest and the first date", () => {
    const item = find("webhook-alerts");
    expect(latest(item.releases).version).toBe("1.3.0");
    expect(published(item)).toBe("2026-10-14");
    expect(published({ ...item, releases: [] })).toBe("");
  });

  it("must exist", () => {
    expect(() => latest([])).toThrow("an item without releases");
  });
});

describe("permissionsOf", () => {
  it("is the latest release's for code and nothing for data", () => {
    expect(permissionsOf(find("cross-alerts"))).toEqual([{ kind: "notify" }]);
    expect(permissionsOf(find("bands-20-2"))).toEqual([]);
  });
});

describe("tierOf", () => {
  it("puts data, signed code and risky code apart", () => {
    expect(tierOf(find("newsprint"))).toBe("data");
    expect(tierOf(find("trade-journal"))).toBe("signed");
    expect(tierOf(find("position-sizer"))).toBe("verified");
  });

  it("goes by the latest release", () => {
    const p = plugin([
      { version: "1.0.0", date: "2026-01-01", permissions: [{ kind: "orders", live: true }] },
      { version: "1.1.0", date: "2026-02-01", permissions: [] },
    ]);
    expect(tierOf(p)).toBe("signed");
  });
});

describe("historyOf", () => {
  it("lists releases newest first with their permission changes", () => {
    const p = plugin([
      { version: "1.0.0", date: "2026-01-01", permissions: [{ kind: "storage" }] },
      { version: "1.1.0", date: "2026-02-01", permissions: [{ kind: "storage" }, { kind: "notify" }] },
      { version: "1.2.0", date: "2026-03-01", permissions: [{ kind: "notify" }] },
    ]);
    expect(historyOf(p)).toEqual([
      { version: "1.2.0", date: "2026-03-01", added: [], removed: [{ kind: "storage" }] },
      { version: "1.1.0", date: "2026-02-01", added: [{ kind: "notify" }], removed: [] },
      { version: "1.0.0", date: "2026-01-01", added: [{ kind: "storage" }], removed: [] },
    ]);
  });
});

describe("permissionRows", () => {
  it("names the release that last added each permission", () => {
    const p = plugin([
      { version: "1.0.0", date: "2026-01-01", permissions: [{ kind: "storage" }, { kind: "notify" }] },
      { version: "1.1.0", date: "2026-02-01", permissions: [{ kind: "storage" }] },
      { version: "1.2.0", date: "2026-03-01", permissions: [{ kind: "storage" }, { kind: "notify" }] },
    ]);
    expect(permissionRows(p)).toEqual([
      { permission: { kind: "storage" }, since: "1.0.0" },
      { permission: { kind: "notify" }, since: "1.2.0" },
    ]);
  });
});
