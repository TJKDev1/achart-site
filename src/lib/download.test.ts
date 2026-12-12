import { describe, expect, it } from "vitest";
import {
  archLabel,
  defaultInstaller,
  downloadLabel,
  downloadUrl,
  formatSize,
  heroInstaller,
  installersFor,
  menuGroups,
  menuNote,
  platformOrder,
  releaseProblems,
  versionLine,
} from "./download.ts";
import { operatingSystems } from "./os.ts";
import { release, type Installer, type Release } from "./release.ts";

const sha = "0123456789abcdef".repeat(4);
const win: Installer = { os: "Windows", format: ".msi", arch: "x64", file: "a.msi", bytes: 1, sha256: sha };
const macArm: Installer = {
  os: "macOS",
  format: ".dmg",
  arch: "arm64",
  file: "a.dmg",
  bytes: 2,
  sha256: sha,
};
const macIntel: Installer = {
  os: "macOS",
  format: ".dmg",
  arch: "x64",
  file: "b.dmg",
  bytes: 3,
  sha256: sha,
};
const macUniversal: Installer = { ...macArm, arch: "universal", file: "c.dmg" };
const linux: Installer = { os: "Linux", format: ".deb", arch: "arm64", file: "a.deb", bytes: 4, sha256: sha };
const out: Release = {
  released: true,
  version: "10.20.30",
  date: "2027-02-28",
  downloads: "https://example.com/v10.20.30/",
  notes: "https://example.com/notes",
  requirements: { Windows: "w", macOS: "m", Linux: "l" },
  installers: [win, macArm, macIntel, linux],
};

describe("the release", () => {
  it("has an installer for every platform", () => {
    for (const os of operatingSystems) expect(installersFor(release, os).length).toBeGreaterThan(0);
  });

  it("gets the planned default installers", () => {
    expect(defaultInstaller(release, "Windows")).toMatchObject({ format: ".msi", arch: "x64" });
    expect(defaultInstaller(release, "macOS")).toMatchObject({ format: ".dmg", arch: "universal" });
    expect(defaultInstaller(release, "Linux")).toMatchObject({ format: ".AppImage", arch: "x64" });
    expect(installersFor(release, "macOS")).toHaveLength(1);
  });

  it("has real facts once it's out", () => {
    expect(releaseProblems(release).length === 0).toBe(release.released);
  });
});

describe("download", () => {
  it("puts the visitor's platform first", () => {
    expect(platformOrder("Windows")).toEqual(["Windows", "macOS", "Linux"]);
    expect(platformOrder("macOS")).toEqual(["macOS", "Windows", "Linux"]);
    expect(platformOrder("Linux")).toEqual(["Linux", "Windows", "macOS"]);
  });

  it("lists a platform's installers", () => {
    expect(installersFor(out, "macOS")).toEqual([macArm, macIntel]);
  });

  it("links each file in the release's downloads", () => {
    expect(downloadUrl(out, win)).toBe("https://example.com/v10.20.30/a.msi");
  });

  it("names Mac processors the way Apple does", () => {
    expect(archLabel(macArm)).toBe("Apple silicon");
    expect(archLabel(macIntel)).toBe("Intel");
    expect(archLabel(macUniversal)).toBe("Apple silicon and Intel");
    expect(archLabel(win)).toBe("x64");
    expect(archLabel(linux)).toBe("arm64");
  });

  it("measures sizes in megabytes", () => {
    expect(formatSize(84_213_000)).toBe("84.2 MB");
    expect(formatSize(960_000)).toBe("1.0 MB");
  });

  it("says when there's nothing to download yet", () => {
    expect(downloadLabel(out, "Linux")).toBe("Download for Linux");
    expect(downloadLabel({ ...out, released: false }, "Linux")).toBe("Not released yet");
    expect(downloadLabel(out)).toBe("Download");
    expect(downloadLabel({ ...out, released: false })).toBe("Not released yet");
  });
});

const winArm: Installer = { ...win, arch: "arm64", file: "b.msi", bytes: 5 };
const many: Release = { ...out, installers: [win, winArm, macUniversal, linux] };

describe("the hero's download", () => {
  it("defaults to the first installer listed for the platform", () => {
    expect(defaultInstaller(many, "Windows")).toBe(win);
    expect(defaultInstaller(many, "macOS")).toBe(macUniversal);
    expect(defaultInstaller({ ...many, installers: [win] }, "Linux")).toBeUndefined();
    expect(defaultInstaller(many)).toBeUndefined();
  });

  it("downloads directly only once it's out and the OS is known", () => {
    expect(heroInstaller(many, "Windows")).toBe(win);
    expect(heroInstaller(many)).toBeUndefined();
    expect(heroInstaller({ ...many, released: false }, "Windows")).toBeUndefined();
  });

  it("writes the version line", () => {
    expect(versionLine({ ...out, version: "1.2.0" }, { ...win, bytes: 84_213_000 })).toBe(
      "v1.2.0 · .msi · 84.2 MB",
    );
  });
});

/** A menu entry for a file in `many`. */
const entry = (format: string, arch: string, file: string) => ({
  format,
  arch,
  size: "0.0 MB",
  href: `https://example.com/v10.20.30/${file}`,
  file: true,
});

describe("the hero's menu", () => {
  it("lists every other installer, the visitor's platform first", () => {
    expect(menuGroups(many, "Windows")).toEqual([
      { os: "Windows", items: [entry(".msi", "arm64", "b.msi")] },
      { os: "macOS", items: [entry(".dmg", "Apple silicon and Intel", "c.dmg")] },
      { os: "Linux", items: [entry(".deb", "arm64", "a.deb")] },
    ]);
  });

  it("drops a platform with nothing left and lists everything when the OS is unknown", () => {
    expect(menuGroups(many, "macOS").map((group) => group.os)).toEqual(["Windows", "Linux"]);
    expect(menuGroups(many).map((group) => group.items.length)).toEqual([2, 1, 1]);
    expect(menuGroups(many, "Linux").map((group) => group.os)).toEqual(["Windows", "macOS"]);
    const twoLinux = { ...many, installers: [...many.installers, { ...linux, file: "b.deb" }] };
    expect(menuGroups(twoLinux, "Linux").map((group) => group.os)).toEqual(["Linux", "Windows", "macOS"]);
  });

  it("keeps the same entries before the release, each pointing at the download page", () => {
    const before = menuGroups({ ...many, released: false }, "Windows");
    expect(before.map((group) => group.items.length)).toEqual([1, 1, 1]);
    expect(before[0]?.items[0]).toEqual({
      format: ".msi",
      arch: "arm64",
      size: undefined,
      href: "/download/",
      file: false,
    });
  });

  it("says once that nothing is out yet", () => {
    expect(menuNote({ ...many, released: false })).toBe("Not released yet");
    expect(menuNote(many)).toBeUndefined();
  });
});

describe("releaseProblems", () => {
  it("passes a complete release", () => {
    expect(releaseProblems(out)).toEqual([]);
  });

  it("finds placeholders", () => {
    expect(releaseProblems({ ...out, version: "1.2" })).toContain("version 1.2");
    expect(releaseProblems({ ...out, version: "v1.2.3" })).toContain("version v1.2.3");
    expect(releaseProblems({ ...out, version: "1.2.3-beta" })).toContain("version 1.2.3-beta");
    expect(releaseProblems({ ...out, date: "0000-00-00" })).toContain("date 0000-00-00");
    expect(releaseProblems({ ...out, date: "2027-02-30" })).toContain("date 2027-02-30");
    expect(releaseProblems({ ...out, date: "soon" })).toContain("date soon");
    expect(releaseProblems({ ...out, downloads: "https://example.com/v1.2.2/" })).toEqual([
      "downloads https://example.com/v1.2.2/",
    ]);
  });

  it("finds missing and broken installers", () => {
    expect(releaseProblems({ ...out, installers: [win, macArm] })).toEqual(["no installer for Linux"]);
    expect(releaseProblems({ ...out, installers: [...out.installers, { ...win, arch: "arm64" }] })).toEqual([
      "two installers share a file name",
    ]);
    const broken = { ...win, file: "b.msi", bytes: 0, sha256: sha.toUpperCase() };
    expect(releaseProblems({ ...out, installers: [...out.installers, broken] })).toEqual([
      "b.msi: size",
      "b.msi: sha256",
    ]);
    const short = { ...win, file: "c.msi", bytes: Number.NaN, sha256: `${sha}0` };
    expect(releaseProblems({ ...out, installers: [...out.installers, short] })).toEqual([
      "c.msi: size",
      "c.msi: sha256",
    ]);
    const partial = { ...win, file: "d.msi", sha256: sha.slice(1) };
    expect(releaseProblems({ ...out, installers: [...out.installers, partial] })).toEqual(["d.msi: sha256"]);
  });
});
