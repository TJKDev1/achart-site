// The two things the build can make: the whole site in dist/, or only the coming-soon page in
// dist-soon/ (`pnpm build:soon`), which achart.app serves until the app is out. The page registry
// has one list of pages per build (`builds` in src/pages.tsx).

export type Build = "site" | "soon";

/** The build a Vite mode asks for: `--mode soon` for the coming-soon page, the site otherwise. */
export function buildOf(mode: string): Build {
  return mode === "soon" ? "soon" : "site";
}

/** The build a script's arguments name: none for the site. */
export function parseBuild(args: readonly string[]): Build {
  const [arg = "site"] = args;
  if (arg === "site" || arg === "soon") return arg;
  throw new Error(`unknown build: ${arg} (wants site or soon)`);
}

export function outDirOf(build: Build): string {
  return build === "soon" ? "dist-soon" : "dist";
}

/** The client entries the coming-soon build bundles. A test holds its pages to these. */
export const soonEntries: readonly string[] = ["src/client/base.ts", "src/client/soon.ts"];

/**
 * The client entries (name to file) a build bundles out of `all`. The coming-soon build leaves
 * out every other page's code, so nothing of the unpublished site ships with it.
 */
export function entriesOf(build: Build, all: Record<string, string>): Record<string, string> {
  if (build === "site") return all;
  return Object.fromEntries(Object.entries(all).filter(([, file]) => soonEntries.includes(file)));
}
