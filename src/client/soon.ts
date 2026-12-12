// The coming-soon page (src/pages/Soon.tsx): "Coming soon" in candles on one chart, or a word per
// chart on a phone. The candles print in from the left once, unless the visitor asks for less
// motion.
import "../styles/soon.css";
import { createChart, type Chart, type ChartOptions } from "../browser/chart/chart.ts";
import { onThemeChange, themeState } from "../browser/theme-store.ts";
import { capRows, letterCandles, letterRuns } from "../lib/lettering.ts";
import { resolveTheme } from "../lib/theme/resolve.ts";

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
const lead = 4;
const tail = 3;

// Nearly full-width bodies, so a stroke's candles close up into a solid bar.
const theme = () => {
  const { theme: id, mode } = themeState();
  return { ...resolveTheme(id, mode), "candle-width": "0.95" };
};

/** Two candles per glyph column where they'd be at least 2.5 px apart, one otherwise. */
function perFor(word: string, width: number): number {
  const bars = letterRuns(word, 2).length + lead + tail;
  return (width - 76) / bars >= 2.5 ? 2 : 1;
}

function printIn(chart: Chart, options: ChartOptions): void {
  const last = options.data.length - 1;
  if (stillness.matches) return;
  let cut = lead;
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
let shape = "";

function build(): void {
  const words = phone.matches ? ["Coming", "soon"] : ["Coming soon"];
  // One density for both words on a phone, so their strokes match.
  const per = Math.min(...words.map((word, i) => perFor(word, hosts[i]?.clientWidth ?? 0)));
  const next = `${words.join("|")}:${per}`;
  if (next === shape) return;
  shape = next;
  for (const { chart, stop } of live) {
    stop();
    chart.destroy();
  }
  let start = Date.UTC(2026, 11, 14);
  live = words.map((word, i) => {
    const host = hosts[i];
    if (host === undefined) throw new Error(`missing chart ${i}`);
    const data = letterCandles(word, { start, base, unit, lead, tail, per });
    start += data.length * 3600e3;
    const options: ChartOptions = {
      data,
      features: { volume: true },
      theme: theme(),
      prices,
      topMin: 4,
      volumeShare: 0.05,
      barPx: 1,
      rightPad: 1,
      ...(section === null ? {} : { container: section }),
    };
    const chart = createChart(host, options);
    const unfollow = onThemeChange(() => {
      chart.setTheme(theme());
    });
    printIn(chart, options);
    return { chart, stop: unfollow };
  });
}

build();
phone.addEventListener("change", build);
addEventListener("resize", build);
