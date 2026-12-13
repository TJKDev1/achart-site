// Filtering, searching and ordering the listings. Order is by name or by newest only: nobody can
// pay for a place, and there is no popularity ranking (achart-app NEUTRALITY rule 8).
import { kinds, type Item, type Kind } from "./types.ts";
import { isCode, kindName, published, runsCode } from "./item.ts";

export type Runs = "all" | "data" | "code";
type Order = "name" | "newest";

export interface Filter {
  kind: Kind | "all";
  runs: Runs;
  query: string;
  order: Order;
}

export const defaultFilter: Filter = { kind: "all", runs: "all", query: "", order: "name" };

/** Every word of `query` appears in the item's name, author, kind or summary. */
export function matches(item: Item, query: string): boolean {
  const text = [item.name, item.author, kindName(item.kind), item.summary].join(" ").toLowerCase();
  // Any white space parts words, such as a tab or no-break space pasted into `?q=`.
  const words = query.toLowerCase().match(/\S+/gu) ?? [];
  return words.every((word) => text.includes(word));
}

function runsMatch(item: Item, runs: Runs): boolean {
  return runs === "all" || isCode(item) === (runs === "code");
}

const byName = (a: Item, b: Item) => a.name.localeCompare(b.name, "en");

/** The items `filter` keeps, in its order. Newest is by first release, then by name. */
export function browse(items: readonly Item[], filter: Filter): Item[] {
  const kept = items.filter(
    (item) =>
      (filter.kind === "all" || item.kind === filter.kind) &&
      runsMatch(item, filter.runs) &&
      matches(item, filter.query),
  );
  if (filter.order === "name") return kept.toSorted(byName);
  return kept.toSorted((a, b) => published(b).localeCompare(published(a)) || byName(a, b));
}

/** How many items each kind chip would show under the other filters. */
export function kindCounts(items: readonly Item[], filter: Filter): Record<Kind | "all", number> {
  const shown = browse(items, { ...filter, kind: "all" });
  const counts: Record<Kind | "all", number> = {
    all: shown.length,
    theme: 0,
    preset: 0,
    layout: 0,
    "study-set": 0,
    script: 0,
    plugin: 0,
  };
  for (const item of shown) counts[item.kind] += 1;
  return counts;
}

/** What a screen reader hears after the filters change. */
export function shownLabel(count: number): string {
  if (count === 0) return "Nothing matches";
  return count === 1 ? "1 listing" : `${count} listings`;
}

/** Switching between data and code drops a kind filter the switch rules out. */
export function withRuns(filter: Filter, runs: Runs): Filter {
  if (runs === "all") return { ...filter, runs };
  // Stryker disable next-line ConditionalExpression,StringLiteral: equivalent, "all" comes out "all" below too
  if (filter.kind === "all") return { ...filter, runs };
  return { ...filter, runs, kind: runsCode(filter.kind) === (runs === "code") ? filter.kind : "all" };
}

function isKind(value: string | null): value is Kind {
  return kinds.some((kind) => kind === value);
}

/**
 * The filter a URL's query string asks for, such as `?kind=plugin&q=alerts`. A kind that data or
 * code rules out drops, as it does when the switch changes.
 */
export function parseFilter(search: string): Filter {
  const params = new URLSearchParams(search);
  const kind = params.get("kind");
  const runs = params.get("runs");
  const filter: Filter = {
    kind: isKind(kind) ? kind : "all",
    runs: runs === "data" || runs === "code" ? runs : "all",
    query: params.get("q") ?? "",
    order: params.get("order") === "newest" ? "newest" : "name",
  };
  return withRuns(filter, filter.runs);
}

/** The query string for `filter`, leaving out defaults; empty when everything is default. */
export function filterSearch(filter: Filter): string {
  const params = new URLSearchParams();
  if (filter.kind !== "all") params.set("kind", filter.kind);
  if (filter.runs !== "all") params.set("runs", filter.runs);
  if (filter.query.trim() !== "") params.set("q", filter.query.trim());
  if (filter.order !== "name") params.set("order", filter.order);
  const search = params.toString();
  return search === "" ? "" : `?${search}`;
}
