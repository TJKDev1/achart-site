// The coming-soon page (src/pages/Soon.tsx): "Coming soon" in candles on one chart, or a word per
// chart on a phone. The candles print in from the left once, unless the visitor asks for less
// motion.
import "../styles/soon.css";
import { createChart, type Chart, type ChartOptions } from "../browser/chart/chart.ts";
import { onThemeChange, themeState } from "../browser/theme-store.ts";
import { glyphRows, letterCandles } from "../lib/lettering.ts";
import { resolveTheme } from "../lib/theme/resolve.ts";

const section = document.querySelector<HTMLElement>(".soon");
const hosts = [...document.querySelectorAll<HTMLElement>("[data-chart^='soon-']")];
const phone = matchMedia("(max-width: 760px)");
const stillness = matchMedia("(prefers-reduced-motion: reduce)");

const base = 100_000;
const unit = 100;
// The candles' prices reach a little past the glyphs' rows (lettering.ts): 3 rows hang below the
// baseline, the rest stand above it.
const prices = { lo: base - 3.5 * unit, hi: base + (glyphRows - 3 + 0.5) * unit };
const rows = (prices.hi - prices.lo) / unit;

const theme = () => {
  const { theme: id, mode } = themeState();
  return resolveTheme(id, mode);
};

/**
 * Margins that keep the letters in proportion, centred in the space under the logo: a glyph row
 * is as tall as two bars are wide (a glyph column), a little taller on a phone where the words
 * are short.
 */
function fit(host: HTMLElement, options: ChartOptions, top: number): void {
  const { width, height } = host.getBoundingClientRect();
  const step = (width - 76) / options.data.length;
  const room = (height - 24) * 0.88;
  const block = Math.min(rows * step * (phone.matches ? 3.2 : 2.1), room - top - 28);
  options.topMin = Math.max(top, (room - block) / 2);
  options.bottomMin = room - block - options.topMin;
}

function printIn(chart: Chart, options: ChartOptions): void {
  const last = options.data.length - 1;
  if (stillness.matches) return;
  let cut = 4;
  const frame = () => {
    cut += 1;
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
  let start = Date.UTC(2026, 11, 14);
  live = words.map((word, i) => {
    const host = hosts[i];
    if (host === undefined) throw new Error(`missing chart ${i}`);
    // On a phone every pixel of width goes to the letters.
    const edges = phone.matches ? { lead: 4, tail: 1 } : {};
    const data = letterCandles(word, { start, base, unit, ...edges });
    start += data.length * 3600e3;
    const options: ChartOptions = {
      data,
      features: { volume: true },
      theme: theme(),
      prices,
      barPx: 1,
      rightPad: 3,
      ...(section === null ? {} : { container: section }),
    };
    const top = i === 0 ? 72 : 24;
    fit(host, options, top);
    const chart = createChart(host, options);
    const resize = new ResizeObserver(() => {
      fit(host, options, top);
      chart.layout();
    });
    resize.observe(host);
    const unfollow = onThemeChange(() => {
      chart.setTheme(theme());
    });
    printIn(chart, options);
    return {
      chart,
      stop: () => {
        resize.disconnect();
        unfollow();
      },
    };
  });
}

build();
phone.addEventListener("change", build);
