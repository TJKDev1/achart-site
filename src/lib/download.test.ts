import { describe, expect, it } from "vitest";
import {
  archLabel,
  downloadLabel,
  downloadUrl,
  formatSize,
  installersFor,
  platformOrder,
  releaseProblems,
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
