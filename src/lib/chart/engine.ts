// Pure helpers bridging the site's sample candles and chart options to the lite web engine
// (`achart`, ADR 0068). Kept side-effect-free for unit and mutation testing.
import type { Bar, Point } from "achart";
import { at, type Candle } from "./data.ts";
import type { ChartFeatures } from "./features.ts";
import type { Series } from "./studies.ts";

/**
 * Whether the lite web engine can draw `features` faithfully. Charts with interactive drawings,
 * draggable orders, replay scrubbing, script marker labels or multi-colour oscillator panes stay
 * on the prototype canvas until the full web build adds them.
 */
export function canUseEngine(features: ChartFeatures): boolean {
  if (features.orders !== undefined || features.cut !== undefined) return false;
  if (features.pane !== undefined && features.pane !== "none") return false;
  return (
    features.ichimoku !== true &&
    features.avwap !== true &&
    features.volumeProfile !== true &&
    features.trend !== true &&
    features.channel !== true &&
    features.fib !== true &&
    features.zone !== true &&
    features.note !== true &&
    features.emaCross !== true
  );
}

/** Converts site sample candles to `achart` bars with one-decimal prices. */
export function candlesToBars(data: readonly Candle[]): Bar[] {
  return data.map((candle) => ({
    time: candle.t,
    open: roundPrice(candle.o),
    high: roundPrice(candle.h),
    low: roundPrice(candle.l),
    close: roundPrice(candle.c),
    volume: candle.v,
  }));
}

/** Converts a study array aligned with `data` into `achart` points, mapping non-finite gaps to null. */
export function seriesToPoints(data: readonly Candle[], values: Series): Point[] {
  return data.map((candle, index) => {
    const value = values[index] ?? NaN;
    return {
      time: candle.t,
      value: Number.isFinite(value) ? roundPrice(value) : null,
    };
  });
}

/**
 * Initial visible time span so the rightmost bars fill `width` at about `barPx` per bar, leaving
 * `rightPad` empty intervals past the last candle. Returns `null` when the inputs cannot form a
 * positive time span.
 */
export function initialRange(
  data: readonly Candle[],
  width: number,
  barPx: number,
  rightPad: number,
): { from: number; to: number } | null {
  if (data.length < 2 || barPx <= 0 || rightPad < 0) return null;
  const interval = at(data, 1).t - at(data, 0).t;
  if (interval <= 0) return null;
  const visible = Math.min(data.length, Math.max(30, Math.round((width - 70) / barPx)));
  return {
    from: at(data, data.length - visible).t,
    to: at(data, data.length - 1).t + rightPad * interval,
  };
}

/** Index of the candle in `data` nearest `time` (clamped to valid indices, 0 if empty). */
export function barIndexAt(data: readonly Candle[], time: number): number {
  let lo = 0;
  let hi = data.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (at(data, mid).t < time) lo = mid + 1;
    else hi = mid;
  }
  if (lo === 0) return 0;
  return time - at(data, lo - 1).t < at(data, lo).t - time ? lo - 1 : lo;
}

/** Rounds a price to one decimal place (matching `formatPrice`), keeping legend text compact. */
function roundPrice(value: number): number {
  return Math.round(value * 10) / 10;
}
