// Data and framing for the coming-soon page's charts (src/client/soon.ts).
// Keeps the lettering's layout and bar packing out of DOM code so tests cover every number.
import type { Bar } from "achart";
import type { Candle } from "./chart/data.ts";
import { letterCandles, letterRuns } from "./lettering.ts";

/** One chart on the coming-soon page, with its full bars, starting slice and fixed time span. */
export interface SoonPane {
  readonly word: string;
  readonly bars: readonly Bar[];
  /** Bars shown on frame zero when animating: includes the first letter stem so the y-axis starts in scale. */
  readonly initialCount: number;
  readonly range: { readonly from: number; readonly to: number };
}

/** Viewport and motion flags that pick how the coming-soon charts lay out and start. */
export interface SoonLayout {
  readonly phone: boolean;
  readonly reducedMotion?: boolean;
}

/**
 * The coming-soon page's chart panes: `"Coming soon"` in one chart on desktop, or `"Coming"` over
 * `"soon"` on a phone. Stacked words share one bar count so their strokes are the same width, with
 * the shorter word centred by flat bars.
 */
export function soonPanes({ phone, reducedMotion = false }: SoonLayout): SoonPane[] {
  const words = phone ? ["Coming", "soon"] : ["Coming soon"];
  const widest = Math.max(...words.map((word) => letterRuns(word).length));
  let start = firstStart;
  return words.map((word) => {
    const spare = widest - letterRuns(word).length;
    const lead = edgeLead + Math.floor(spare / 2);
    const tail = edgeTail + Math.ceil(spare / 2);
    const bars = letterCandles(word, { start, base: basePrice, unit: rowUnit, lead, tail }).map((candle) =>
      candleToBar(candle),
    );
    start += bars.length * hourMs;
    const first = bars[0];
    const last = bars.at(-1);
    // Stryker disable next-line all: every word in `words` produces at least edgeLead + edgeTail bars
    if (first === undefined || last === undefined) throw new Error(`no bars for "${word}"`);
    return {
      word,
      bars,
      initialCount: reducedMotion ? bars.length : Math.min(bars.length, lead + 2),
      range: { from: first.time, to: last.time },
    };
  });
}

/** Converts a site `Candle` to the engine's `Bar`, rounding prices so the OHLC legend stays short. */
export function candleToBar(candle: Candle): Bar {
  return {
    time: candle.t,
    open: Math.round(candle.o),
    high: Math.round(candle.h),
    low: Math.round(candle.l),
    close: Math.round(candle.c),
    volume: candle.v,
  };
}

/** Flat bars at each end of the longest word, keeping the letters off the edges. */
const edgeLead = 2;
const edgeTail = 2;
const hourMs = 3_600_000;
const firstStart = Date.UTC(2026, 11, 14);
const basePrice = 100_000;
const rowUnit = 100;
