// The coming-soon page (src/pages/Soon.tsx): "Coming soon" in candles on one chart, or a word per
// chart on a phone. The candles print in from the left once, unless the visitor asks for less
// motion.
import "../styles/soon.css";
import { createChart, type Chart, type ChartOptions } from "../browser/chart/chart.ts";
import { onThemeChange, themeState } from "../browser/theme-store.ts";
import { capRows, letterCandles, letterRuns } from "../lib/lettering.ts";
import { resolveTheme, type ResolvedTheme } from "../lib/theme/resolve.ts";

const section = document.querySelector<HTMLElement>(".soon");
const hosts = [...document.querySelectorAll<HTMLElement>("[data-chart^='soon-']")];
const phone = matchMedia("(max-width: 760px)");
const stillness = matchMedia("(prefers-reduced-motion: reduce)");

// The price range is fixed so capitals take 55% of the pane, with the baseline 35% up from its
// bottom: room under it for the g's tail and no empty band below.
const base = 100_000;
const unit = 100;
const pane = (capRows * unit) / 0.55;
const prices = { lo: base - 0.35 * pane, hi: base + 0.65 * pane };
// Flat bars at each end: few, so the words take the chart's width.
const lead = 2;
const tail = 2;

/**
 * The theme, with bodies a pixel wider than the bar spacing so a stroke's candles overlap into a
 * solid bar with no seams. Bodies are an odd number of pixels wide (barWidth in
 * src/lib/chart/scale.ts), so the width asked for is the next odd one up.
 */
function theme(host: HTMLElement, bars: number): ResolvedTheme {
  const { theme: id, mode } = themeState();
  // The price axis is at least 64 px wide, so this spacing is at least the real one.
  const step = Math.max(1, host.clientWidth - 64) / bars;
  const body = 2 * Math.ceil(step / 2) + 1;
  return { ...resolveTheme(id, mode), "candle-width": String((body + 0.5) / step) };
}

function printIn(chart: Chart, options: ChartOptions, from: number): void {
  const last = options.data.length - 1;
  if (stillness.matches) return;
  let cut = from;
  const frame = () => {
    cut += 2;
    options.features.cut = Math.min(cut, last);
    chart.draw();
    if (cut < last) requestAnimationFrame(frame);
  };
  options.features.cut = cut;
  requestAnimationFrame(frame);
}

let live: Array<{ chart: Chart; stop: () => void }> = [];

function build(): void {
  for (const { chart, stop } of live) {
    stop();
    chart.destroy();
  }
  const words = phone.matches ? ["Coming", "soon"] : ["Coming soon"];
  // Stacked words share one bar count, so their strokes are the same width; the shorter one is
  // centred with flat bars.
  const widest = Math.max(...words.map((word) => letterRuns(word).length));
  let start = Date.UTC(2026, 11, 14);
  live = words.map((word, i) => {
    const host = hosts[i];
    if (host === undefined) throw new Error(`missing chart ${i}`);
    const spare = widest - letterRuns(word).length;
    const edges = { lead: lead + Math.floor(spare / 2), tail: tail + Math.ceil(spare / 2) };
    const data = letterCandles(word, { start, base, unit, ...edges });
    start += data.length * 3600e3;
    const options: ChartOptions = {
      data,
      features: { volume: true },
      theme: theme(host, data.length),
      prices,
      topMin: 4,
      volumeShare: 0.05,
      barPx: 1,
      rightPad: 1,
      ...(section === null ? {} : { container: section }),
    };
    const chart = createChart(host, options);
    const restyle = () => {
      chart.setTheme(theme(host, data.length));
    };
    const unfollow = onThemeChange(restyle);
    const resize = new ResizeObserver(restyle);
    resize.observe(host);
    printIn(chart, options, edges.lead);
    return {
      chart,
      stop: () => {
        unfollow();
        resize.disconnect();
      },
    };
  });
}

build();
phone.addEventListener("change", build);
