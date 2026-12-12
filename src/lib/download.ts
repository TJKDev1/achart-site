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

/** The chip on a download: Apple's names for the Mac's two kinds of processor. */
export function archLabel(installer: Installer): string {
  if (installer.os !== "macOS") return installer.arch;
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
