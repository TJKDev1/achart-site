// What the home page's sections share in the browser: the sample series, the current theme
// resolved for the canvases, and the page-only look settings (hollow candles, red up).
import { createChart, type Chart, type ChartOptions } from "../../browser/chart/chart.ts";
import { onThemeChange, themeState } from "../../browser/theme-store.ts";
import type { ChartFeatures } from "../../lib/chart/features.ts";
import { candles } from "../../lib/home.ts";
import { resolveTheme, type Look, type ResolvedTheme } from "../../lib/theme/resolve.ts";

type ChartTuning = Omit<ChartOptions, "data" | "features" | "theme">;

export interface Home {
  readonly look: Required<Look>;
  theme(): ResolvedTheme;
  /** Creates the chart in `[data-chart=name]` and keeps it in the current theme. */
  chart(name: string, features: ChartFeatures, tuning?: ChartTuning): Chart;
  /** Runs now and after every change of theme, mode or look. */
  onRestyle(listener: (theme: ResolvedTheme) => void): void;
  /** Call after changing `look`. Theme and mode changes restyle by themselves. */
  restyle(): void;
}

/** The element `selector` finds in `root`; a missing one is a bug in the markup. */
export function $(selector: string, root: ParentNode = document): HTMLElement {
  const found = root.querySelector<HTMLElement>(selector);
  if (found === null) throw new Error(`missing ${selector}`);
  return found;
}

export function createHome(): Home {
  const look: Required<Look> = { hollow: false, redUp: false };
  const resolve = () => {
    const { theme, mode } = themeState();
    return resolveTheme(theme, mode, look);
  };
  let theme = resolve();
  const listeners: Array<(theme: ResolvedTheme) => void> = [];

  const restyle = () => {
    theme = resolve();
    // Red up swaps the market colours of the page's text too, not only the charts'.
    const style = document.documentElement.style;
    for (const key of ["up", "down"] as const) {
      if (look.redUp) style.setProperty(`--${key}`, theme[key]);
      else style.removeProperty(`--${key}`);
    }
    for (const listener of listeners) listener(theme);
  };
  onThemeChange(restyle);

  return {
    look,
    theme: () => theme,
    chart(name, features, tuning = {}) {
      const chart = createChart($(`[data-chart="${name}"]`), { ...tuning, data: candles, features, theme });
      listeners.push((t) => {
        chart.setTheme(t);
      });
      return chart;
    },
    onRestyle(listener) {
      listeners.push(listener);
      listener(theme);
    },
    restyle,
  };
}

/** Sets aria-pressed on each element to `pressed(element)`. */
export function press(
  selector: string,
  pressed: (el: HTMLElement) => boolean,
  root: ParentNode = document,
): void {
  for (const el of root.querySelectorAll<HTMLElement>(selector))
    el.setAttribute("aria-pressed", String(pressed(el)));
}

/** Calls `handler` for clicks on buttons matching `selector` inside `root`. */
export function onButton(
  root: ParentNode,
  selector: string,
  handler: (button: HTMLButtonElement) => void,
): void {
  root.addEventListener("click", (e) => {
    const button =
      e.target instanceof Element ? e.target.closest<HTMLButtonElement>(`button${selector}`) : null;
    if (button !== null) handler(button);
  });
}

/** Opens or closes a non-modal <dialog>. */
export function showDialog(dialog: HTMLElement, open: boolean): void {
  if (!(dialog instanceof HTMLDialogElement)) throw new TypeError("not a <dialog>");
  if (open) dialog.show();
  else dialog.close();
}
