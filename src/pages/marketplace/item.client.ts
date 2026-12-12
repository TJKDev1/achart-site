// An item page's chart preview: what the item draws over the sample candles, in the site's
// theme, or for a theme item in that theme's own colours.
import { createChart } from "../../browser/chart/chart.ts";
import { onThemeChange, themeState } from "../../browser/theme-store.ts";
import type { ChartFeatures } from "../../lib/chart/features.ts";
import { candles, initialOrders } from "../../lib/home.ts";
import { catalogue } from "../../lib/marketplace/catalogue.ts";
import { type Item } from "../../lib/marketplace/types.ts";
import { resolveItemTheme } from "../../lib/marketplace/theme.ts";
import { resolveTheme, type ResolvedTheme } from "../../lib/theme/resolve.ts";

function featuresOf(item: Item): ChartFeatures {
  if (item.kind === "theme") return { volume: true, ma: true };
  if (!("draws" in item) || item.draws === undefined) return {};
  const { orders, ...rest } = item.draws;
  return orders === true ? { ...rest, orders: initialOrders() } : rest;
}

function themeFor(item: Item): ResolvedTheme {
  const { theme, mode } = themeState();
  return item.kind === "theme" ? resolveItemTheme(item, mode) : resolveTheme(theme, mode);
}

export function initItem(): void {
  const page = document.querySelector<HTMLElement>("[data-item-page]");
  const host = document.querySelector<HTMLElement>('[data-chart="item"]');
  const item = catalogue.find((i) => i.id === page?.dataset.itemPage);
  if (host === null || item === undefined) return;
  const chart = createChart(host, {
    data: candles,
    features: featuresOf(item),
    theme: themeFor(item),
    barPx: 7,
    topMin: 16,
    rightPad: 4,
  });
  onThemeChange(() => {
    chart.setTheme(themeFor(item));
  });
}
