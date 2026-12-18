// What the home page's sections share in the browser: the sample series, the current theme
// resolved for the canvases, and the page-only look settings (hollow candles, red up).
import type { ThemeObject } from "achart";
import { createChart, type Chart, type ChartOptions } from "../../browser/chart/chart.ts";
import { createEngineChart } from "../../browser/engine-chart.ts";
import { onThemeChange, themeState } from "../../browser/theme-store.ts";
import { canUseEngine } from "../../lib/chart/engine.ts";
import type { ChartFeatures } from "../../lib/chart/features.ts";
import { candles } from "../../lib/home.ts";
import { engineTheme } from "../../lib/theme/engine.ts";
import type { Mode } from "../../lib/theme/ids.ts";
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

function mountHomeEngineChart(
  host: HTMLElement,
  features: ChartFeatures,
  tuning: ChartTuning,
  theme: ThemeObject,
  mode: Mode,
  listeners: Set<(nextTheme: ThemeObject, nextMode: Mode) => void>,
): Chart {
  const engine = createEngineChart(host, {
    data: candles,
    features,
    theme,
    mode,
    barPx: tuning.barPx,
    rightPad: tuning.rightPad,
    container: tuning.container,
  });
  const listener = (nextTheme: ThemeObject, nextMode: Mode) => {
    engine.setAppearance(nextTheme, nextMode);
  };
  listeners.add(listener);
  // Appearance updates flow through `listeners`, and `achart` manages its own ResizeObserver and
  // redraw loop, so `setTheme`, `layout` and `draw` on the shared `Chart` handle are no-ops.
  return {
    setTheme() {},
    layout() {},
    draw() {},
    follow() {
      engine.follow();
    },
    destroy() {
      listeners.delete(listener);
      engine.destroy();
    },
  };
}

function applyMarketVars(redUp: boolean, theme: ResolvedTheme): void {
  // Red up swaps the market colours of the page's text too, not only the charts'.
  const style = document.documentElement.style;
  for (const key of ["up", "down"] as const) {
    if (redUp) style.setProperty(`--${key}`, theme[key]);
    else style.removeProperty(`--${key}`);
  }
}

export function createHome(): Home {
  const look: Required<Look> = { hollow: false, redUp: false };
  let state = themeState();
  let lastLook: Required<Look> = { ...look };
  let theme = resolveTheme(state.theme, state.mode, look);
  let liteTheme = engineTheme(state.theme, look);
  const listeners: Array<(theme: ResolvedTheme) => void> = [];
  const engineListeners = new Set<(theme: ThemeObject, mode: Mode) => void>();

  const restyle = () => {
    const next = themeState();
    const themeChanged =
      next.theme !== state.theme || look.hollow !== lastLook.hollow || look.redUp !== lastLook.redUp;
    state = next;
    lastLook = { ...look };
    theme = resolveTheme(state.theme, state.mode, look);
    if (themeChanged) liteTheme = engineTheme(state.theme, look);
    applyMarketVars(look.redUp, theme);
    for (const listener of listeners) listener(theme);
    for (const listener of engineListeners) listener(liteTheme, state.mode);
  };
  onThemeChange(restyle);

  return {
    look,
    theme: () => theme,
    chart(name, features, tuning = {}) {
      const host = $(`[data-chart="${name}"]`);
      if (canUseEngine(features)) {
        return mountHomeEngineChart(host, features, tuning, liteTheme, state.mode, engineListeners);
      }
      const chart = createChart(host, { ...tuning, data: candles, features, theme });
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

// Where focus was when each open dialog opened, to give it back on close.
const openers = new WeakMap<HTMLDialogElement, HTMLElement>();
const closesOnEscape = new WeakSet<HTMLDialogElement>();

/**
 * Opens or closes a non-modal <dialog>. Opening moves focus to its first button and Escape closes
 * it; closing gives focus back to what had it before, as the buttons that held it are gone.
 */
export function showDialog(dialog: HTMLElement, open: boolean): void {
  if (!(dialog instanceof HTMLDialogElement)) throw new TypeError("not a <dialog>");
  if (open) {
    if (document.activeElement instanceof HTMLElement) openers.set(dialog, document.activeElement);
    dialog.show();
    dialog.querySelector("button")?.focus();
    if (!closesOnEscape.has(dialog)) {
      closesOnEscape.add(dialog);
      dialog.addEventListener("keydown", (e) => {
        if (e.key === "Escape") showDialog(dialog, false);
      });
    }
    return;
  }
  const hadFocus = dialog.contains(document.activeElement);
  dialog.close();
  if (hadFocus) openers.get(dialog)?.focus();
}
