// The chart's geometry: grid steps, bar widths, and a price scale that keeps bars clear of the
// text laid over the chart. Pure numbers; src/browser/chart.ts draws with them.

/** A round grid step (1, 2 or 5 times a power of ten) at or near `raw`. */
export function niceStep(raw: number): number {
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const f = raw / magnitude;
  if (f < 1.5) return magnitude;
  if (f < 3) return 2 * magnitude;
  if (f < 7) return 5 * magnitude;
  return 10 * magnitude;
}

/** A candle body's width in whole pixels for bars `spacing` apart: odd, so the wick centres. */
export function barWidth(spacing: number, candleWidth: number): number {
  const width = Math.max(1, Math.floor(spacing * candleWidth));
  return width % 2 === 0 && width > 2 ? width - 1 : width;
}

/** Hours between time-axis labels, so labels sit at least 84 px apart. */
export function hourStep(spacing: number): number {
  return [1, 2, 3, 4, 6, 12].find((hours) => hours * spacing >= 84) ?? 24;
}

/** Text over the chart: above the bars (`top`) or below them (`bottom`), in chart pixels. */
export interface Overlay {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  pos: "top" | "bottom";
}

/**
 * An overlay with 14 px of clearance around an element's box. One that starts near the left edge
 * reaches the edge, so no bar slips in beside it.
 */
export function overlayAround(
  box: { left: number; right: number; top: number; bottom: number },
  pos: Overlay["pos"],
): Overlay {
  return {
    x0: box.left < 60 ? -1 : box.left - 14,
    x1: box.right + 14,
    y0: box.top - 14,
    y1: box.bottom + 14,
    pos,
  };
}

/** A visible bar: its centre and its high and low. */
interface Bar {
  x: number;
  h: number;
  l: number;
}

export interface FitInput {
  /** The price range to show. */
  lo: number;
  hi: number;
  /** The highest bar may reach `top`, the lowest `bottom` (pixels, top < bottom). */
  top: number;
  bottom: number;
  overlays: readonly Overlay[];
  bars: readonly Bar[];
  /** Bar spacing, to tell which bars an overlay covers. */
  spacing: number;
}

/** y = base - (price - lo) * k: `k` pixels per price unit, `base` the y of `lo`. */
export interface Fit {
  k: number;
  base: number;
}

interface Limit {
  pos: Overlay["pos"];
  /** The overlay's edge facing the bars. */
  edge: number;
  /** The highest high under a top overlay, or the lowest low over a bottom one. */
  price: number;
}

function limits(overlays: readonly Overlay[], bars: readonly Bar[], spacing: number): Limit[] {
  return overlays.flatMap((o) => {
    const under = bars.filter((b) => b.x + spacing / 2 >= o.x0 && b.x - spacing / 2 <= o.x1);
    if (under.length === 0) return [];
    const price = o.pos === "top" ? Math.max(...under.map((b) => b.h)) : Math.min(...under.map((b) => b.l));
    return [{ pos: o.pos, edge: o.pos === "top" ? o.y1 : o.y0, price }];
  });
}

/** The base that fits every limit at scale `k`, or null if none does. */
function baseAt(k: number, input: FitInput, list: readonly Limit[]): number | null {
  let lowest = input.bottom;
  let highest = input.top + (input.hi - input.lo) * k;
  for (const limit of list) {
    const y = limit.edge + (limit.price - input.lo) * k;
    if (limit.pos === "top") highest = Math.max(highest, y);
    else lowest = Math.min(lowest, y);
  }
  return highest <= lowest ? lowest : null;
}

/** The largest scale that fits, found by bisection; null if even a flat chart doesn't fit. */
function solve(input: FitInput, list: readonly Limit[]): Fit | null {
  let fits = 0;
  let fails = (input.bottom - input.top) / (input.hi - input.lo);
  const full = baseAt(fails, input, list);
  if (full !== null) return { k: fails, base: full };
  for (let i = 0; i < 40; i++) {
    const mid = (fits + fails) / 2;
    if (baseAt(mid, input, list) === null) fails = mid;
    else fits = mid;
  }
  const base = baseAt(fits, input, list);
  return base === null ? null : { k: fits, base };
}

/**
 * The largest price scale that keeps every bar clear of the overlays. When clearing the bottom
 * overlays too would squash the bars below 30% of the full height, only the top ones count.
 */
export function fitPrices(input: FitInput): Fit {
  const full = (input.bottom - input.top) / (input.hi - input.lo);
  const all = solve(input, limits(input.overlays, input.bars, input.spacing));
  // Stryker disable next-line EqualityOperator: bisection approaches from below, so k is never exactly 30%
  if (all !== null && all.k >= full * 0.3) return all;
  const tops = input.overlays.filter((o) => o.pos === "top");
  return solve(input, limits(tops, input.bars, input.spacing)) ?? { k: full, base: input.bottom };
}

/**
 * The low and high of the finite values, for a pane's scale. Indicators are NaN while they warm
 * up, so those are skipped. A flat or empty range is widened so the pane can still divide by it.
 */
export function finiteRange(values: Iterable<number>): { lo: number; hi: number } {
  let lo = Infinity;
  let hi = -Infinity;
  for (const value of values) {
    if (!Number.isFinite(value)) continue;
    lo = Math.min(lo, value);
    hi = Math.max(hi, value);
  }
  if (lo > hi) return { lo: -1, hi: 1 };
  if (lo === hi) return { lo: lo - 1, hi: hi + 1 };
  return { lo, hi };
}

/** A CSS length in px (`"5px"`, `"5"`), or `fallback` for anything else (`rem`, `calc()`, ""). */
export function pxOr(value: string, fallback: number): number {
  const match = /^\s*(-?\d+(?:\.\d+)?)(?:px)?\s*$/u.exec(value);
  return match?.[1] === undefined ? fallback : Number(match[1]);
}
