// Sample candles. Seeded, so the build and the browser make the same series and a page's
// prerendered prices match what its charts draw.

export interface Candle {
  /** Open time, milliseconds since the epoch (UTC). */
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

/** A small seeded random number generator: the same seed gives the same numbers in [0, 1). */
export function mulberry32(seed: number): () => number {
  // Unsigned 32-bit state: the same bits as the usual signed version, so the same numbers.
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface CandleOptions {
  count?: number;
  seed?: number;
  /** First open time. */
  start?: number;
  /** First open price. */
  open?: number;
  interval?: number;
}

/** A BTC-like hourly series: a slow wave, noise, and a rally near the end. */
export function makeCandles(options: CandleOptions = {}): Candle[] {
  const { count = 140, seed = 42, start = Date.UTC(2026, 11, 4), open = 94200, interval = 3600e3 } = options;
  const random = mulberry32(seed);
  const out: Candle[] = [];
  let price = open;
  for (let i = 0; i < count; i++) {
    const drift = Math.sin(i / 18) * 55 + (i > 90 ? 40 : 0);
    const o = price;
    const c = o + drift + (random() - 0.5) * 520;
    const h = Math.max(o, c) + random() * 260;
    const l = Math.min(o, c) - random() * 260;
    const v = Math.round(120 + random() * 380 + Math.abs(c - o) * 0.6);
    out.push({ t: start + i * interval, o, h, l, c, v });
    price = c;
  }
  return out;
}

/** `list[i]`, or an error if it's out of range. */
export function at<T>(list: readonly T[], i: number): T {
  const value = list[i];
  if (value === undefined) throw new RangeError(`index ${i} is outside 0..${list.length - 1}`);
  return value;
}
