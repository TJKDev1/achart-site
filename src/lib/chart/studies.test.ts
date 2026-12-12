import { describe, expect, it } from "vitest";
import { makeCandles, type Candle } from "./data.ts";
import {
  adx,
  anchoredVwap,
  bollinger,
  computeStudies,
  crosses,
  ema,
  highestIn,
  ichimoku,
  lowestIn,
  macd,
  rsi,
  sma,
  studiesOf,
  val,
} from "./studies.ts";

const candle = (h: number, l: number, c: number, v = 1): Candle => ({ t: 0, o: c, h, l, c, v });
const closes = (...list: number[]) => list.map((c) => candle(c, c, c));
/** Bars whose highs and lows rise by one each bar. */
const rising = (n: number) => Array.from({ length: n }, (_, i) => candle(i + 1, i, i + 0.5));

describe("averages", () => {
  it("reads a series with NaN outside it", () => {
    expect(val([4, 5], 1)).toBe(5);
    expect(val([4, 5], 2)).toBeNaN();
    expect(val([4, 5], -1)).toBeNaN();
  });

  it("computes the EMA from the first value", () => {
    expect(ema([1, 2, 3], 3)).toEqual([1, 1.5, 2.25]);
    expect(ema([0, 4], 1)).toEqual([0, 4]);
    expect(ema([], 3)).toEqual([]);
  });

  it("computes the SMA once a window is full", () => {
    expect(sma([1, 2, 3, 4], 2)).toEqual([NaN, 1.5, 2.5, 3.5]);
    expect(sma([1, 2, 3], 3)).toEqual([NaN, NaN, 2]);
  });

  it("puts Bollinger bands a number of deviations out", () => {
    expect(bollinger([1, 2, 4], 2, 3)).toEqual({
      mid: [NaN, 1.5, 3],
      upper: [NaN, 3, 6],
      lower: [NaN, 0, 0],
    });
    const twenty = Array.from({ length: 10 }, () => [1, 3]).flat();
    expect(bollinger(twenty).upper.at(-1)).toBe(4);
    expect(bollinger(twenty).lower.at(18)).toBeNaN();
  });

  it("builds MACD from two EMAs", () => {
    const source = [1, 3, 2, 5, 4, 6];
    const line = ema(source, 2).map((v, i) => v - val(ema(source, 3), i));
    const signal = ema(line, 2);
    expect(macd(source, 2, 3, 2)).toEqual({
      line,
      signal,
      histogram: line.map((v, i) => v - val(signal, i)),
    });
    const defaults = macd(source);
    expect(defaults.line).toEqual(ema(source, 12).map((v, i) => v - val(ema(source, 26), i)));
    expect(defaults.signal).toEqual(ema(defaults.line, 9));
  });
});

describe("extremes", () => {
  const bars = [candle(5, 3, 4), candle(7, 1, 4), candle(7, 1, 4), candle(6, 2, 4), candle(8, 0, 4)];
  it("finds the first lowest low and highest high in a range", () => {
    expect(lowestIn(bars, 0, 3)).toBe(1);
    expect(highestIn(bars, 0, 3)).toBe(1);
    expect(lowestIn(bars, 2, 4)).toBe(4);
    expect(highestIn(bars, 2, 4)).toBe(4);
    expect(lowestIn(bars, 3, 3)).toBe(3);
  });
});

describe("ichimoku", () => {
  it("takes midpoints of 9 and 26 bars and leads the spans by 26", () => {
    const { conversion, base, spanA, spanB } = ichimoku(rising(80));
    expect(conversion[7]).toBeNaN();
    expect(conversion[8]).toBe(4.5);
    expect(conversion[30]).toBe(26.5);
    expect(base[24]).toBeNaN();
    expect(base[25]).toBe(13);
    expect(base[40]).toBe(28);
    expect(spanA[49]).toBeNaN();
    expect(spanA[50]).toBe((21.5 + 13) / 2);
    expect(spanA[60]).toBe((31.5 + 23) / 2);
    expect(spanB[75]).toBeNaN();
    expect(spanB[76]).toBe(26);
  });
});

describe("rsi", () => {
  it("averages gains and losses", () => {
    expect(rsi(closes(1, 2, 1, 3), 2)).toEqual([NaN, NaN, 50, 100 - 100 / 6]);
    expect(rsi(closes(3, 2, 1, 0), 2)).toEqual([NaN, NaN, 0, 0]);
    // Period 3: gains 1, 0, 2 then 0; losses 0, 1, 0 then 1.
    const gain = (2 * 3) / 3 / 3;
    const loss = (1 + 2 * (1 / 3)) / 3;
    expect(rsi(closes(1, 2, 1, 3, 2), 3)).toEqual([NaN, NaN, NaN, 75, 100 - 100 / (1 + gain / loss)]);
  });

  it("stays below 100 when nothing falls", () => {
    for (const value of rsi(closes(1, 2, 3, 4), 2).slice(2)) {
      expect(value).toBeLessThan(100);
      expect(value).toBeGreaterThan(99.99);
    }
  });

  it("uses 14 bars by default", () => {
    const out = rsi(closes(...Array.from({ length: 16 }, (_, i) => i % 3)));
    expect(out[13]).toBeNaN();
    expect(out.slice(14)).toEqual(rsi(closes(...Array.from({ length: 16 }, (_, i) => i % 3)), 14).slice(14));
    expect(out[14]).not.toBeNaN();
  });
});

const n = NaN;
const adxBars = [
  [10, 8, 9],
  [11, 9, 10],
  [10.5, 8.5, 9],
  [12, 9.5, 11.5],
  [11, 9, 9.5],
  [13, 10, 12.5],
  [12.5, 10.5, 11],
  [14, 11, 13.5],
  [14.5, 10, 12],
  [15, 9.5, 12],
  [16, 9, 13],
  [15, 8, 10],
  [14.5, 9, 12],
  [13, 9.5, 11],
].map(([h = 0, l = 0, c = 0]) => candle(h, l, c));

/** Pinned values. Bars 8 to 13 are outside and inside bars, where the +DM and -DM rules matter. */
const adxExpected = {
  plus: [
    n,
    n,
    n,
    37.23404255319149,
    21.671826625386995,
    38.25226710634791,
    27.310182460270756,
    36.19516562220233,
    19.24184375223092,
    10.352266398663398,
    12.195661194974114,
    7.161410870843938,
    4.817623459159119,
    3.6708394460134555,
  ],
  minus: [
    n,
    n,
    n,
    6.382978723404256,
    12.074303405572756,
    6.430338004946415,
    4.59093584461448,
    2.79319606087735,
    11.893486900030934,
    6.3987914247489055,
    3.4000231294090426,
    7.893530562576707,
    5.310134930071062,
    4.046113800757906,
  ],
  adx: [
    n,
    n,
    n,
    n,
    n,
    57.46930732741142,
    62.052108943981544,
    69.92528655966929,
    54.48397275790854,
    44.189763556734704,
    48.25914155038193,
    33.793756361424364,
    24.150166235452648,
    17.721106151471506,
  ],
};

describe("adx", () => {
  it("matches known values", () => {
    expect(adx(adxBars, 3)).toEqual({
      plus: adxExpected.plus,
      minus: adxExpected.minus,
      adx: adxExpected.adx,
    });
  });

  it("reads a steady climb as a strong trend", () => {
    const out = adx(rising(40));
    expect(out.adx[26]).toBeNaN();
    expect(out.adx[27]).toBeCloseTo(100, 10);
    expect(out.plus[14]).toBeGreaterThan(0);
    expect(out.minus[39]).toBe(0);
  });

  it("reads flat bars as no trend", () => {
    expect(
      adx(
        Array.from({ length: 8 }, () => candle(2, 1, 1.5)),
        3,
      ).adx.at(-1),
    ).toBe(0);
  });
});

describe("anchoredVwap", () => {
  it("weights typical prices by volume from the anchor", () => {
    const bars = [candle(9, 9, 9, 5), candle(3, 3, 3, 1), candle(6, 3, 6, 3)];
    expect(anchoredVwap(bars, 1)).toEqual([NaN, 3, 4.5]);
  });
});

describe("crosses", () => {
  it("finds crosses from a bar on", () => {
    const slow = [10, 10, 10, 10, 10, 10, 10, 10];
    const fast = [0, 1, 0, -1, -2, 0, 1, 2].map((d) => d + 10);
    expect(crosses(fast, slow, 0)).toEqual([
      [1, 1],
      [3, -1],
      [6, 1],
    ]);
    expect(crosses(fast, slow, 3)).toEqual([
      [3, -1],
      [6, 1],
    ]);
    expect(crosses([1, -1], [0, 0], 0)).toEqual([[1, -1]]);
  });
});

describe("computeStudies", () => {
  it("collects every study for the sample series", () => {
    const data = makeCandles();
    const close = data.map((c) => c.c);
    const s = computeStudies(data);
    expect(s.ema9).toEqual(ema(close, 9));
    expect(s.ema20).toEqual(ema(close, 20));
    expect(s.ema21).toEqual(ema(close, 21));
    expect(s.ema50).toEqual(ema(close, 50));
    expect(s.bollinger).toEqual(bollinger(close));
    expect(s.ichimoku).toEqual(ichimoku(data));
    expect(s.rsi).toEqual(rsi(data));
    expect(s.adx).toEqual(adx(data));
    expect(s.macd).toEqual(macd(close));
    expect(s.anchor).toBe(lowestIn(data, 60, 90));
    expect(s.avwap).toEqual(anchoredVwap(data, s.anchor));
    const a = lowestIn(data, 30, 75);
    const b = lowestIn(data, 95, 130);
    expect(s.trend).toEqual({ a, b, pa: data[a]?.l, pb: data[b]?.l });
    expect(s.fib).toEqual({ hi: highestIn(data, 20, 50), lo: lowestIn(data, 50, 90) });
    const body = data.slice(100, 115).flatMap((c) => [c.o, c.c]);
    expect(s.zone).toEqual({ a: 100, b: 114, lo: Math.min(...body), hi: Math.max(...body) });
    expect(s.emaCrosses).toEqual(crosses(ema(close, 9), ema(close, 21), 22));
  });
});

describe("computeStudies on other series", () => {
  it("scales the drawings to the series length", () => {
    const data = makeCandles({ count: 70 });
    const s = computeStudies(data);
    expect(s.anchor).toBe(lowestIn(data, 30, 45));
    expect(s.zone.a).toBe(50);
    expect(s.zone.b).toBe(57);
    expect(computeStudies(makeCandles({ count: 1 })).zone).toEqual({
      a: 0,
      b: 0,
      lo: 94200,
      hi: 94252.57395099849,
    });
  });

  it("computes once per series", () => {
    const data = makeCandles({ count: 30 });
    expect(studiesOf(data)).toBe(studiesOf(data));
    expect(studiesOf(data)).toEqual(computeStudies(data));
  });
});
