// The marketplace index in the browser: filters, search and order over the prerendered cards,
// and each card's small chart. The filter itself is plain functions in src/lib/marketplace.
import { fitCanvas } from "../../browser/mini.ts";
import { onThemeChange, themeState } from "../../browser/theme-store.ts";
import {
  browse,
  filterSearch,
  kindCounts,
  parseFilter,
  shownLabel,
  withRuns,
  type Filter,
} from "../../lib/marketplace/browse.ts";
import { catalogue } from "../../lib/marketplace/catalogue.ts";
import { kinds, type Item } from "../../lib/marketplace/types.ts";
import { resolveItemTheme } from "../../lib/marketplace/theme.ts";
import { resolveTheme } from "../../lib/theme/resolve.ts";
import { $, onButton, press } from "../home/context.ts";
import { drawThumb } from "./thumb.ts";

function isKindOrAll(value: string | undefined): value is Filter["kind"] {
  return value === "all" || kinds.some((kind) => kind === value);
}

function drawCards(root: HTMLElement): void {
  const { theme, mode } = themeState();
  const site = resolveTheme(theme, mode);
  for (const canvas of root.querySelectorAll<HTMLCanvasElement>(".mcard:not([hidden]) [data-thumb]")) {
    const item = catalogue.find((i) => i.id === canvas.dataset.thumb);
    const c = fitCanvas(canvas);
    if (item === undefined || c === null) continue;
    if (item.kind === "theme") drawThumb(c, resolveItemTheme(item, mode), { ma: true });
    else if ("draws" in item && item.draws !== undefined) drawThumb(c, site, item.draws);
  }
}

/** Shows the cards `filter` keeps, in its order, and updates the controls and the URL. */
function show(root: HTMLElement, cards: ReadonlyMap<string, HTMLElement>, filter: Filter): void {
  const shown: readonly Item[] = browse(catalogue, filter);
  const ids = new Set(shown.map((item) => item.id));
  for (const [id, card] of cards) card.hidden = !ids.has(id);
  $("[data-cards]", root).append(...shown.flatMap((item) => cards.get(item.id) ?? []));
  $("[data-empty]", root).hidden = shown.length > 0;
  $("[data-shown]", root).textContent = shownLabel(shown.length);

  const counts = kindCounts(catalogue, filter);
  for (const el of root.querySelectorAll<HTMLElement>("[data-count]")) {
    el.textContent = String(isKindOrAll(el.dataset.count) ? counts[el.dataset.count] : 0);
  }
  for (const b of root.querySelectorAll<HTMLButtonElement>("[data-kind]")) {
    b.disabled = isKindOrAll(b.dataset.kind) && counts[b.dataset.kind] === 0;
  }
  press("[data-kind]", (b) => b.dataset.kind === filter.kind, root);
  press("[data-runs]", (b) => b.dataset.runs === filter.runs, root);
  press("[data-order]", (b) => b.dataset.order === filter.order, root);
  history.replaceState(null, "", `${location.pathname}${filterSearch(filter)}${location.hash}`);
}

export function initMarketplace(): void {
  const root = $("[data-market]");
  const search = $("[data-search]", root);
  if (!(search instanceof HTMLInputElement)) throw new TypeError("the search box isn't an <input>");
  const cards = new Map<string, HTMLElement>();
  for (const card of root.querySelectorAll<HTMLElement>("[data-item]"))
    cards.set(card.dataset.item ?? "", card);

  let filter = parseFilter(location.search);
  search.value = filter.query;
  const set = (next: Filter) => {
    filter = next;
    show(root, cards, filter);
    // A card drawn while hidden has no size, so draw the shown ones again.
    drawCards(root);
  };

  onButton(root, "[data-kind]", (b) => {
    if (isKindOrAll(b.dataset.kind)) set({ ...filter, kind: b.dataset.kind });
  });
  onButton(root, "[data-runs]", (b) => {
    const runs = b.dataset.runs;
    if (runs === "all" || runs === "data" || runs === "code") set(withRuns(filter, runs));
  });
  onButton(root, "[data-order]", (b) => {
    set({ ...filter, order: b.dataset.order === "newest" ? "newest" : "name" });
  });
  onButton(root, "[data-clear]", () => {
    search.value = "";
    set(parseFilter(""));
    // The button that had focus is hidden now.
    search.focus();
  });
  search.addEventListener("input", () => {
    set({ ...filter, query: search.value });
  });

  $("[data-filters]", root).hidden = false;
  set(filter);
  const draw = () => {
    drawCards(root);
  };
  onThemeChange(draw);
  addEventListener("resize", draw);
}
