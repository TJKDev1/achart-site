// The docs' table of contents: sections, the groups inside them, and their pages, in reading
// order. Page paths come from the Markdown files under content/docs/.

/** A section of the docs, such as `use`, and the groups of pages it has in subfolders. */
export interface SectionSpec {
  dir: string;
  label: string;
  groups?: ReadonlyArray<{ dir: string; label: string }>;
}

/** A page as the nav needs it. Lower `order` comes first; ties go by label. */
export interface DocEntry {
  path: string;
  label: string;
  order: number;
}

export interface NavLink {
  path: string;
  label: string;
}

export interface NavSection {
  label: string;
  /** The section's own page, such as /docs/use/. */
  path: string;
  links: NavLink[];
  groups: Array<{ label: string; links: NavLink[] }>;
}

/** The page path for a Markdown file under content/docs/: `use/trading.md` is /docs/use/trading/. */
export function docPath(file: string): string {
  if (!/^(?:[\da-z-]+\/)+[\da-z-]+\.md$/u.test(file)) {
    throw new Error(`docs: ${file} isn't a lower-case path to a .md file`);
  }
  const page = file.slice(0, -".md".length);
  return page.endsWith("/index") ? `/docs/${page.slice(0, -"index".length)}` : `/docs/${page}/`;
}

/**
 * A page's place among its siblings: front matter `order` if it has one, which must be a finite
 * number, else `fallback`. content.ts passes a synced page's place in sources.json, and 0 for
 * a page written here, so pages without an order sort by label among the 0s.
 */
export function pageOrder(order: string | undefined, fallback: number, file: string): number {
  if (order === undefined) return fallback;
  const value = Number(order);
  if (order.trim() === "" || !Number.isFinite(value)) {
    throw new Error(`docs: ${file} has order "${order}", which isn't a number`);
  }
  return value;
}

/** A shorter label for the nav: "ChartScript: built-ins" is "Built-ins". */
export function navLabel(title: string): string {
  const label = title.replace(/^[^:]+:\s+/u, "");
  return label.charAt(0).toUpperCase() + label.slice(1);
}

const byOrder = (a: DocEntry, b: DocEntry) => a.order - b.order || a.label.localeCompare(b.label);
const link = ({ path, label }: DocEntry): NavLink => ({ path, label });

/** Sorts `entries` into `sections`. Every section needs an index page and every page a home. */
export function buildNav(entries: readonly DocEntry[], sections: readonly SectionSpec[]): NavSection[] {
  const placed = new Set<string>();
  const take = (prefix: string, depth: number) => {
    const found = entries
      .filter((e) => e.path.startsWith(prefix) && e.path.split("/").length === depth)
      .toSorted(byOrder);
    for (const e of found) placed.add(e.path);
    return found;
  };
  const nav = sections.map((section): NavSection => {
    const base = `/docs/${section.dir}/`;
    const [index] = take(base, 4);
    if (index === undefined) throw new Error(`docs: ${base} has no index.md`);
    return {
      label: section.label,
      path: index.path,
      links: take(base, 5).map((e) => link(e)),
      groups: (section.groups ?? []).map((group) => ({
        label: group.label,
        links: take(`${base}${group.dir}/`, 6).map((e) => link(e)),
      })),
    };
  });
  const lost = entries.find((e) => !placed.has(e.path));
  if (lost !== undefined) throw new Error(`docs: ${lost.path} isn't in a section or group`);
  return nav;
}

/** Every page in reading order: each section's own page, its pages, then its groups'. */
export function readingOrder(nav: readonly NavSection[]): NavLink[] {
  return nav.flatMap((section) => [
    { path: section.path, label: section.label },
    ...section.links,
    ...section.groups.flatMap((group) => group.links),
  ]);
}

/** The pages before and after `path` in reading order. */
export function neighbours(
  order: readonly NavLink[],
  path: string,
): { previous: NavLink | undefined; next: NavLink | undefined } {
  const at = order.findIndex((page) => page.path === path);
  if (at === -1) return { previous: undefined, next: undefined };
  return { previous: order[at - 1], next: order[at + 1] };
}
