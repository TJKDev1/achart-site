// The coming-soon page (src/pages/Soon.tsx): "Coming soon" in candles on the lite web engine
// (ADR 0068), or a word per chart on a phone. The candles print in from the left once, unless the
// visitor asks for less motion.
import "../styles/soon.css";
import { createChart, type Bar, type CandleSeries, type Chart } from "achart";
import { onThemeChange, themeState } from "../browser/theme-store.ts";
import { soonPanes, type SoonPane } from "../lib/soon.ts";
import { engineTheme } from "../lib/theme/engine.ts";

const hosts = [...document.querySelectorAll<HTMLElement>("[data-chart^='soon-']")];
const phone = matchMedia("(max-width: 760px)");
const stillness = matchMedia("(prefers-reduced-motion: reduce)");

interface Mounted {
  readonly chart: Chart;
  readonly stop: () => void;
}

function appendBars(candles: CandleSeries, bars: Bar[], onError: () => void): boolean {
  try {
    candles.append(bars);
    return true;
  } catch {
    onError();
    return false;
  }
}

/**
 * Appends two bars per frame until the whole word is on the chart, flushing immediately if the
 * visitor enables reduced motion mid-animation. Returns a stop callback.
 */
function printIn(candles: CandleSeries, pane: SoonPane, onError: () => void): () => void {
  let cut = pane.initialCount;
  if (cut >= pane.bars.length) return () => {};
  let raf = 0;
  let stopped = false;

  const stop = () => {
    stopped = true;
    cancelAnimationFrame(raf);
    stillness.removeEventListener("change", onStillness);
  };

  const flush = () => {
    if (stopped || cut >= pane.bars.length) return;
    const rest = pane.bars.slice(cut);
    cut = pane.bars.length;
    stop();
    appendBars(candles, rest, onError);
  };

  const onStillness = () => {
    if (stillness.matches) flush();
  };

  const step = () => {
    if (stopped) return;
    if (stillness.matches) {
      flush();
      return;
    }
    const next = Math.min(cut + 2, pane.bars.length);
    if (!appendBars(candles, pane.bars.slice(cut, next), onError)) return;
    cut = next;
    if (cut < pane.bars.length) raf = requestAnimationFrame(step);
    else stop();
  };

  stillness.addEventListener("change", onStillness);
  raf = requestAnimationFrame(step);
  return stop;
}

let live: Mounted[] = [];
let generation = 0;

function clear(): void {
  for (const { chart, stop } of live) {
    stop();
    chart.destroy();
  }
  live = [];
}

function addSeries(chart: Chart, pane: SoonPane, showVolume: boolean): CandleSeries {
  const candles = chart.addCandles(pane.bars.slice(0, pane.initialCount), { body_fraction: 1 });
  if (showVolume) {
    const volume = chart.addPane({ height: 0.14 });
    chart.addSeries("histogram", candles, {
      column: "volume",
      colors: "by-bar",
      bar_fraction: 0.9,
      pane: volume,
    });
  }
  chart.setRange(pane.range);
  return candles;
}

function watchTheme(chart: Chart, initial: ReturnType<typeof themeState>, onError: () => void): () => void {
  let current = initial;
  const sync = (next: ReturnType<typeof themeState>) => {
    if (next.theme !== current.theme) chart.setTheme(engineTheme(next.theme));
    if (next.mode !== current.mode) chart.setMode(next.mode);
    current = next;
  };
  sync(themeState());
  return onThemeChange((next) => {
    try {
      sync(next);
    } catch {
      onError();
    }
  });
}

function wirePane(
  chart: Chart,
  pane: SoonPane,
  host: HTMLElement,
  index: number,
  showVolume: boolean,
  token: number,
  initial: ReturnType<typeof themeState>,
): Mounted {
  let stopPrint: (() => void) | undefined;
  let unfollow: (() => void) | undefined;
  let unlistenError: (() => void) | undefined;
  const stop = () => {
    stopPrint?.();
    unfollow?.();
    unlistenError?.();
  };
  const teardown = () => {
    stop();
    if (token === generation) {
      generation++;
      clear();
    }
    chart.destroy();
  };
  try {
    // The second pane sits inside aria-hidden="true" on phones, so its canvas must not take focus.
    if (index > 0) {
      const canvas = host.lastElementChild;
      if (canvas instanceof HTMLCanvasElement) canvas.removeAttribute("tabindex");
    }
    const candles = addSeries(chart, pane, showVolume);
    unlistenError = chart.on("error", teardown);
    unfollow = watchTheme(chart, initial, teardown);
    stopPrint = printIn(candles, pane, teardown);
    return { chart, stop };
  } catch (error: unknown) {
    stop();
    chart.destroy();
    throw error;
  }
}

async function mountPane(
  pane: SoonPane,
  host: HTMLElement,
  index: number,
  showVolume: boolean,
  token: number,
): Promise<Mounted | null> {
  const initial = themeState();
  const chart = await createChart(host, {
    theme: engineTheme(initial.theme),
    mode: initial.mode,
    timeZone: "utc",
    wheel: "always",
    legend: false,
    ...(index === 0 ? { label: "Coming soon, drawn in candlesticks" } : {}),
  });
  if (token !== generation) {
    chart.destroy();
    return null;
  }
  return wirePane(chart, pane, host, index, showVolume, token, initial);
}

async function build(): Promise<void> {
  const token = ++generation;
  clear();
  const isPhone = phone.matches;
  const panes = soonPanes({ phone: isPhone, reducedMotion: stillness.matches });
  const results = await Promise.allSettled(
    panes.map((pane, index) => {
      const host = hosts[index];
      if (host === undefined) return Promise.reject(new Error(`missing chart ${index}`));
      return mountPane(pane, host, index, !isPhone, token);
    }),
  );
  const mounted = results.flatMap((result) =>
    result.status === "fulfilled" && result.value !== null ? [result.value] : [],
  );
  if (token !== generation || mounted.length !== panes.length) {
    for (const item of mounted) {
      item.stop();
      item.chart.destroy();
    }
    return;
  }
  live = mounted;
}

void build();
phone.addEventListener("change", () => {
  void build();
});
