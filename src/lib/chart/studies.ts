// Indicators and the sample drawings' anchor points, computed once per series. A value that
// doesn't exist yet (the first bars of a moving average) is NaN.
import { at, type Candle } from "./data.ts";

export type Series = readonly number[];

/** `series[i]`, or NaN out of range. */
export const val = (series: Series, i: number): number => series[i] ?? NaN;

export function ema(source: Series, period: number): number[] {
  const k = 2 / (period + 1);
  const out: number[] = [];
  let e = source[0] ?? NaN;
  for (const v of source) {
    e = v * k + e * (1 - k);
    out.push(e);
  }
  return out;
}

export function sma(source: Series, period: number): number[] {
  return source.map((_, i) =>
    i < period - 1 ? NaN : source.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0) / period,
  );
}

export function bollinger(source: Series, period = 20, width = 2) {
  const mid = sma(source, period);
  // Before the first full window `m` is NaN, and so is the deviation.
  const deviation = mid.map((m, i) => {
    const window = source.slice(i - period + 1, i + 1);
    return Math.sqrt(window.reduce((a, b) => a + (b - m) ** 2, 0) / period);
  });
  return {
    mid,
    upper: mid.map((m, i) => m + width * val(deviation, i)),
    lower: mid.map((m, i) => m - width * val(deviation, i)),
  };
}

export function lowestIn(data: readonly Candle[], from: number, to: number): number {
  let k = from;
  for (let i = from; i <= to; i++) if (at(data, i).l < at(data, k).l) k = i;
  return k;
}

export function highestIn(data: readonly Candle[], from: number, to: number): number {
  let k = from;
  for (let i = from; i <= to; i++) if (at(data, i).h > at(data, k).h) k = i;
  return k;
}

function midpoint(data: readonly Candle[], i: number, period: number): number {
  if (i < period - 1) return NaN;
  let h = -Infinity;
  let l = Infinity;
  for (let j = i - period + 1; j <= i; j++) {
    h = Math.max(h, at(data, j).h);
    l = Math.min(l, at(data, j).l);
  }
  return (h + l) / 2;
}

export function ichimoku(data: readonly Candle[]) {
  const conversion = data.map((_, i) => midpoint(data, i, 9));
  const base = data.map((_, i) => midpoint(data, i, 26));
  // The spans lead by 26 bars; before that `val` and `midpoint` give NaN.
  const spanA = data.map((_, i) => (val(conversion, i - 25) + val(base, i - 25)) / 2);
  const spanB = data.map((_, i) => midpoint(data, i - 25, 52));
  return { conversion, base, spanA, spanB };
}

export function rsi(data: readonly Candle[], period = 14): number[] {
  const out = Array.from({ length: data.length }, () => NaN);
  let gain = 0;
  let loss = 0;
  for (let i = 1; i < data.length; i++) {
    const change = at(data, i).c - at(data, i - 1).c;
    const up = Math.max(change, 0);
    const down = Math.max(-change, 0);
    if (i <= period) {
      gain += up / period;
      loss += down / period;
      if (i === period) out[i] = 100 - 100 / (1 + gain / (loss || 1e-9));
    } else {
      gain = (gain * (period - 1) + up) / period;
      loss = (loss * (period - 1) + down) / period;
      out[i] = 100 - 100 / (1 + gain / (loss || 1e-9));
    }
  }
  return out;
}

export function adx(data: readonly Candle[], period = 14) {
  const plus: number[] = [];
  const minus: number[] = [];
  const line: number[] = [];
  const dxs: number[] = [];
  let tr = 0;
  let plusDm = 0;
  let minusDm = 0;
  let average = NaN;
  for (let i = 0; i < data.length; i++) {
    if (i === 0) {
      plus.push(NaN);
      minus.push(NaN);
      line.push(NaN);
      continue;
    }
    const c = at(data, i);
    const p = at(data, i - 1);
    const up = c.h - p.h;
    const down = p.l - c.l;
    const range = Math.max(c.h - c.l, Math.abs(c.h - p.c), Math.abs(c.l - p.c));
    tr = tr - tr / period + range;
    // Stryker disable next-line EqualityOperator: at up = 0 both versions add 0
    plusDm = plusDm - plusDm / period + (up > down && up > 0 ? up : 0);
    // Stryker disable next-line EqualityOperator: at down = 0 both versions add 0
    minusDm = minusDm - minusDm / period + (down > up && down > 0 ? down : 0);
    const pi = (100 * plusDm) / tr;
    const mi = (100 * minusDm) / tr;
    const dx = (100 * Math.abs(pi - mi)) / (pi + mi || 1);
    dxs.push(dx);
    if (i < period) {
      plus.push(NaN);
      minus.push(NaN);
      line.push(NaN);
      continue;
    }
    // The first average covers bars 1..period, all of `dxs` so far.
    average = Number.isNaN(average)
      ? dxs.reduce((a, b) => a + b, 0) / period
      : (average * (period - 1) + dx) / period;
    plus.push(pi);
    minus.push(mi);
    line.push(i < period * 2 - 1 ? NaN : average);
  }
  return { plus, minus, adx: line };
}

export function macd(source: Series, fast = 12, slow = 26, signalPeriod = 9) {
  const a = ema(source, fast);
  const b = ema(source, slow);
  const line = a.map((v, i) => v - val(b, i));
  const signal = ema(line, signalPeriod);
  return { line, signal, histogram: line.map((v, i) => v - val(signal, i)) };
}

export function anchoredVwap(data: readonly Candle[], anchor: number): number[] {
  let pv = 0;
  let volume = 0;
  return data.map((c, i) => {
    if (i < anchor) return NaN;
    pv += ((c.h + c.l + c.c) / 3) * c.v;
    volume += c.v;
    return pv / volume;
  });
}

/** Where `fast` crosses `slow` from bar `from` on: the bar index and the direction. */
export function crosses(fast: Series, slow: Series, from: number): Array<[number, 1 | -1]> {
  const out: Array<[number, 1 | -1]> = [];
  // At bar 0 `before` is NaN, so nothing counts as a cross.
  fast.forEach((value, i) => {
    if (i < from) return;
    const now = value - val(slow, i);
    const before = val(fast, i - 1) - val(slow, i - 1);
    if (now > 0 && before <= 0) out.push([i, 1]);
    if (now < 0 && before >= 0) out.push([i, -1]);
  });
  return out;
}

/** Everything the chart renderer draws from one series. */
export function computeStudies(data: readonly Candle[]) {
  const n = data.length;
  // The sample drawings sit at fixed fractions of the series (tuned on 140 bars).
  const bar = (i: number) => Math.min(n - 1, Math.round((i * n) / 140));
  const closes = data.map((c) => c.c);
  const trendA = lowestIn(data, bar(30), bar(75));
  const trendB = lowestIn(data, bar(95), bar(130));
  const anchor = lowestIn(data, bar(60), bar(90));
  const ema9 = ema(closes, 9);
  const ema21 = ema(closes, 21);
  let zoneLo = Infinity;
  let zoneHi = -Infinity;
  for (let i = bar(100); i <= bar(114); i++) {
    zoneLo = Math.min(zoneLo, at(data, i).c, at(data, i).o);
    zoneHi = Math.max(zoneHi, at(data, i).c, at(data, i).o);
  }
  return {
    ema9,
    ema20: ema(closes, 20),
    ema21,
    ema50: ema(closes, 50),
    bollinger: bollinger(closes),
    ichimoku: ichimoku(data),
    rsi: rsi(data),
    adx: adx(data),
    macd: macd(closes),
    anchor,
    avwap: anchoredVwap(data, anchor),
    trend: { a: trendA, b: trendB, pa: at(data, trendA).l, pb: at(data, trendB).l },
    fib: { hi: highestIn(data, bar(20), bar(50)), lo: lowestIn(data, bar(50), bar(90)) },
    zone: { a: bar(100), b: bar(114), lo: zoneLo, hi: zoneHi },
    emaCrosses: crosses(ema9, ema21, 22),
  };
}

export type Studies = ReturnType<typeof computeStudies>;

const cache = new WeakMap<readonly Candle[], Studies>();

/** `computeStudies`, once per series. */
export function studiesOf(data: readonly Candle[]): Studies {
  let studies = cache.get(data);
  if (!studies) {
    studies = computeStudies(data);
    cache.set(data, studies);
  }
  return studies;
}
