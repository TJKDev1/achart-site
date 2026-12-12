// Where a link in a docs page goes. The synced pages keep the links they have on GitHub, so a
// relative link names a file in their own repository: one that is also a page here becomes that
// page, a page of the engine's book goes to the published book, and anything else goes to GitHub.

/** The GitHub account the repositories live under. */
const githubOwner = "TJKDev1";

/** The engine's published book (mdBook, achartengine/.github/workflows/pages.yml). */
export const engineBook = `https://${githubOwner.toLowerCase()}.github.io/achartengine/`;

/** A docs page's Markdown file: its repository and its path there. */
export interface Source {
  repo: string;
  path: string;
}

export const sourceKey = (source: Source) => `${source.repo}/${source.path}`;

/** The file on GitHub. */
export function githubUrl(source: Source): string {
  return `https://github.com/${githubOwner}/${source.repo}/blob/main/${source.path}`;
}

/** `path` joined to the folder of `from`, or undefined if it climbs out of the repository. */
export function joinPath(from: string, path: string): string | undefined {
  const parts = from.split("/").slice(0, -1);
  for (const part of path.split("/")) {
    if (part === "..") {
      if (parts.pop() === undefined) return undefined;
    } else if (part !== ".") {
      parts.push(part);
    }
  }
  return parts.join("/");
}

/**
 * The address for `href` in the page made from `from`. `pages` maps `sourceKey` of each file
 * that is a page here to the page's path. Undefined means the link is unsafe and becomes text.
 */
export function resolveLink(
  href: string,
  from: Source,
  pages: ReadonlyMap<string, string>,
): string | undefined {
  // `//host/path` names another site without a scheme to check, so it isn't allowed.
  if (href.startsWith("//")) return undefined;
  if (href.startsWith("#") || href.startsWith("/")) return href;
  const scheme = /^([a-z][\d+.a-z-]*):/iu.exec(href)?.[1];
  if (scheme !== undefined) return /^(?:https?|mailto)$/iu.test(scheme) ? href : undefined;
  const at = href.indexOf("#");
  const hash = at === -1 ? "" : href.slice(at);
  const target = joinPath(from.path, at === -1 ? href : href.slice(0, at));
  if (target === undefined) return undefined;
  const page = pages.get(sourceKey({ repo: from.repo, path: target }));
  if (page !== undefined) return page + hash;
  if (from.repo === "achartengine" && /^docs\/.+\.md$/u.test(target)) {
    return `${engineBook}${target.slice("docs/".length, -".md".length)}.html${hash}`;
  }
  return githubUrl({ repo: from.repo, path: target }) + hash;
}
