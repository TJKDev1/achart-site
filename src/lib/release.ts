// Every fact about the current release, in one place. Launch is a change to this file only: set
// `released`, then fill in the version, date, sizes and checksums. A test holds a released
// release to real values (releaseProblems in download.ts).
//
// Until then every value below is a placeholder, and the site shows "Not released yet" instead
// of the version, date, sizes and checksums. The formats and requirements are plans too: the
// app's installers aren't built yet (achart-app VISION §9, "Release").
//
// Each platform's first installer is the one the home page's button downloads.
import type { Os } from "./os.ts";

export interface Installer {
  os: Os;
  /** What the visitor picks between, such as ".msi". */
  format: string;
  /** "universal" runs on both of the Mac's processors. */
  arch: "x64" | "arm64" | "universal";
  /** The file name in the release's downloads. */
  file: string;
  /** Size in bytes. */
  bytes: number;
  /** Lowercase hex. */
  sha256: string;
}

export interface Release {
  released: boolean;
  version: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  /** Where the files are: each one is `downloads` + `file`. */
  downloads: string;
  notes: string;
  /** The oldest system each platform runs on. */
  requirements: Readonly<Record<Os, string>>;
  installers: readonly Installer[];
}

// Stryker disable all: facts, not logic; download.test.ts checks their shape
const placeholder = { bytes: 0, sha256: "" };

export const release: Release = {
  released: false,
  version: "0.0.0",
  date: "0000-00-00",
  downloads: "https://github.com/TJKDev1/achart-app/releases/download/v0.0.0/",
  notes: "https://github.com/TJKDev1/achart-app/releases",
  requirements: {
    Windows: "Windows 10 or later",
    macOS: "macOS 13 or later",
    Linux: "glibc 2.35 or later",
  },
  installers: [
    { os: "Windows", format: ".msi", arch: "x64", file: "AChart-x64.msi", ...placeholder },
    { os: "Windows", format: ".msi", arch: "arm64", file: "AChart-arm64.msi", ...placeholder },
    { os: "macOS", format: ".dmg", arch: "universal", file: "AChart-universal.dmg", ...placeholder },
    { os: "Linux", format: ".AppImage", arch: "x64", file: "AChart-x64.AppImage", ...placeholder },
    { os: "Linux", format: ".deb", arch: "x64", file: "AChart-x64.deb", ...placeholder },
    { os: "Linux", format: ".rpm", arch: "x64", file: "AChart-x64.rpm", ...placeholder },
  ],
};
