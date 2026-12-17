// An item page's chart preview: what the item draws over the sample candles, in the site's
// theme, or for a theme item in that theme's own colours. Items whose features fit the lite web
// engine (`achart`, ADR 0068) render on it; the rest use the prototype canvas.
import { createChart } from "../../browser/chart/chart.ts";
import { createEngineChart } from "../../browser/engine-chart.ts";
import { onThemeChange, themeState } from "../../browser/theme-store.ts";
import { canUseEngine } from "../../lib/chart/engine.ts";
import type { ChartFeatures } from "../../lib/chart/features.ts";
import { candles, initialOrders } from "../../lib/home.ts";
import { catalogue } from "../../lib/marketplace/catalogue.ts";
import { resolveItemTheme } from "../../lib/marketplace/theme.ts";
import { engineTheme, engineThemePair } from "../../lib/theme/engine.ts";
import { resolveTheme, type ResolvedTheme } from "../../lib/theme/resolve.ts";

type Item = (typeof catalogue)[number];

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

function mountEngineItem(host: HTMLElement, item: Item, features: ChartFeatures): void {
  const fixedTheme =
    item.kind === "theme"
      ? engineThemePair(resolveItemTheme(item, "light"), resolveItemTheme(item, "dark"))
      : null;
  const initial = themeState();
  let lastThemeId = initial.theme;
  let currentTheme = fixedTheme ?? engineTheme(lastThemeId);
  const chart = createEngineChart(host, {
    data: candles,
    features,
    theme: currentTheme,
    mode: initial.mode,
    barPx: 7,
    rightPad: 4,
  });
  onThemeChange(({ theme, mode }) => {
    if (fixedTheme === null && theme !== lastThemeId) {
      lastThemeId = theme;
      currentTheme = engineTheme(theme);
    }
    chart.setAppearance(currentTheme, mode);
  });
}

export function initItem(): void {
  const page = document.querySelector<HTMLElement>("[data-item-page]");
  const host = document.querySelector<HTMLElement>('[data-chart="item"]');
  const item = catalogue.find((i) => i.id === page?.dataset.itemPage);
  if (host === null || item === undefined) return;
  const features = featuresOf(item);
  if (canUseEngine(features)) {
    mountEngineItem(host, item, features);
    return;
  }
  const chart = createChart(host, {
    data: candles,
    features,
    theme: themeFor(item),
    barPx: 7,
    topMin: 16,
    rightPad: 4,
  });
  onThemeChange(() => {
    chart.setTheme(themeFor(item));
  });
}
