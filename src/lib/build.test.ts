import { describe, expect, it } from "vitest";
import { buildOf, entriesOf, outDirOf, parseBuild, soonEntries } from "./build.ts";

describe("buildOf", () => {
  it("makes the coming-soon page for --mode soon and the site otherwise", () => {
    expect(buildOf("soon")).toBe("soon");
    for (const mode of ["production", "development", "test", "site", "Soon"]) {
      expect(buildOf(mode)).toBe("site");
    }
  });
});

describe("parseBuild", () => {
  it("reads a script's argument", () => {
    expect(parseBuild([])).toBe("site");
    expect(parseBuild(["site"])).toBe("site");
    expect(parseBuild(["soon"])).toBe("soon");
  });

  it("refuses a build it doesn't know", () => {
    expect(() => parseBuild(["son"])).toThrow("unknown build: son (wants site or soon)");
    expect(() => parseBuild([""])).toThrow("unknown build:  (wants site or soon)");
  });
});

describe("outDirOf", () => {
  it("writes each build to its own folder", () => {
    expect(outDirOf("site")).toBe("dist");
    expect(outDirOf("soon")).toBe("dist-soon");
  });
});

describe("entriesOf", () => {
  const all = {
    base: "src/client/base.ts",
    home: "src/client/home.ts",
    soon: "src/client/soon.ts",
  };

  it("bundles every entry for the site", () => {
    expect(entriesOf("site", all)).toBe(all);
  });

  it("bundles only the coming-soon page's entries for soon", () => {
    expect(entriesOf("soon", all)).toEqual({ base: "src/client/base.ts", soon: "src/client/soon.ts" });
    expect(soonEntries).toEqual(["src/client/base.ts", "src/client/soon.ts"]);
  });
});
