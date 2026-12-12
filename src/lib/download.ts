// What the download buttons and the download page show for a release (release.ts).
import { operatingSystems, type Os } from "./os.ts";
import type { Installer, Release } from "./release.ts";

/** `first`, then the other platforms in their usual order. */
export function platformOrder(first: Os): Os[] {
  return [first, ...operatingSystems.filter((os) => os !== first)];
}

export function installersFor(release: Release, os: Os): Installer[] {
  return release.installers.filter((installer) => installer.os === os);
}

export function downloadUrl(release: Release, installer: Installer): string {
  return `${release.downloads}${installer.file}`;
}

/** The chip on a download: Apple's names for the Mac's processors. */
export function archLabel(installer: Installer): string {
  if (installer.os !== "macOS") return installer.arch;
  if (installer.arch === "universal") return "Apple silicon and Intel";
  return installer.arch === "arm64" ? "Apple silicon" : "Intel";
}

/** Megabytes, as installers are measured: 84_213_000 bytes is "84.2 MB". */
export function formatSize(bytes: number): string {
  return `${(bytes / 1e6).toFixed(1)} MB`;
}

/** The label of a button that downloads AChart for `os`, or for no OS in particular. */
export function downloadLabel(release: Release, os?: Os): string {
  if (!release.released) return "Not released yet";
  return os === undefined ? "Download" : `Download for ${os}`;
}

/**
 * The installer a visitor on `os` gets by default: the first release.ts lists for it, or none
 * when the OS is unknown. That's x64 on Windows, which arm64 Windows runs too, the universal
 * .dmg and the x64 AppImage.
 */
export function defaultInstaller(release: Release, os?: Os): Installer | undefined {
  return release.installers.find((installer) => installer.os === os);
}

/** What the hero's main button downloads: nothing until the release is out and the OS is known. */
export function heroInstaller(release: Release, os?: Os): Installer | undefined {
  return release.released ? defaultInstaller(release, os) : undefined;
}

/** The line under the hero's button, such as "v1.2.0 · .msi · 84.2 MB". */
export function versionLine(release: Release, installer: Installer): string {
  return `v${release.version} · ${installer.format} · ${formatSize(installer.bytes)}`;
}

interface MenuItem {
  format: string;
  arch: string;
  /** None before the release: the menu says once that nothing is out (menuNote). */
  size: string | undefined;
  href: string;
  /** Whether `href` is the file itself rather than the download page. */
  file: boolean;
}

export interface MenuGroup {
  os: Os;
  items: MenuItem[];
}

/**
 * The hero's "Other downloads" menu: every installer but the one the main button gets on `os`,
 * grouped by platform, `os` first. Before the release each entry links to the download page
 * without a size, and the menu keeps the same entries, so launch changes no layout.
 */
export function menuGroups(release: Release, os?: Os): MenuGroup[] {
  const main = defaultInstaller(release, os);
  // Stryker disable next-line StringLiteral: with no OS, any name that isn't a platform's gives the same menu, because its group is empty and dropped
  const groups = platformOrder(os ?? "Windows").map((platform) => ({
    os: platform,
    items: installersFor(release, platform)
      .filter((installer) => installer !== main)
      .map((installer) => ({
        format: installer.format,
        arch: archLabel(installer),
        size: release.released ? formatSize(installer.bytes) : undefined,
        href: release.released ? downloadUrl(release, installer) : "/download/",
        file: release.released,
      })),
  }));
  return groups.filter((group) => group.items.length > 0);
}

/** The line at the top of that menu: "Not released yet" before the release, nothing after. */
export function menuNote(release: Release): string | undefined {
  return release.released ? undefined : downloadLabel(release);
}

/** What's wrong with a release's facts, if it says it's out: placeholders left, files missing. */
export function releaseProblems(release: Release): string[] {
  const problems: string[] = [];
  if (!/^\d+\.\d+\.\d+$/u.test(release.version)) problems.push(`version ${release.version}`);
  const date = new Date(`${release.date}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== release.date) {
    problems.push(`date ${release.date}`);
  }
  if (!release.downloads.endsWith(`/v${release.version}/`)) problems.push(`downloads ${release.downloads}`);
  for (const os of operatingSystems) {
    if (installersFor(release, os).length === 0) problems.push(`no installer for ${os}`);
  }
  const files = release.installers.map((installer) => installer.file);
  if (new Set(files).size !== files.length) problems.push("two installers share a file name");
  for (const { file, bytes, sha256 } of release.installers) {
    if (!(bytes > 0)) problems.push(`${file}: size`);
    if (!/^[\da-f]{64}$/u.test(sha256)) problems.push(`${file}: sha256`);
  }
  return problems;
}
