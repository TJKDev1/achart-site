import { describe, expect, it } from "vitest";
import { makeCandles, type Candle } from "./data.ts";
import { barIndexAt, candlesToBars, canUseEngine, initialRange, seriesToPoints } from "./engine.ts";
import type { ChartFeatures } from "./features.ts";

describe("canUseEngine", () => {
  it("accepts features the lite web engine draws faithfully", () => {
    expect(canUseEngine({})).toBe(true);
    expect(canUseEngine({ volume: true, ma: true })).toBe(true);
    expect(canUseEngine({ volume: true, ma: true, pane: "none" })).toBe(true);
    expect(canUseEngine({ volume: true, bb: true })).toBe(true);
    expect(canUseEngine({ trend: false, channel: false, fib: false, zone: false, note: false })).toBe(true);
  });

  it("rejects features that still need the prototype canvas", () => {
    const unsupported: ChartFeatures[] = [
      { orders: { entry: 100, sl: 95, tp1: 110, tp2: 120 } },
      { cut: 80 },
      { pane: "rsi" },
      { pane: "adx" },
      { pane: "macd" },
      { ichimoku: true },
      { avwap: true },
      { volumeProfile: true },
      { trend: true },
      { channel: true },
      { fib: true },
      { zone: true },
      { note: true },
      { emaCross: true },
    ];
    for (const features of unsupported) {
      expect(canUseEngine(features)).toBe(false);
    }
  });
});

describe("candlesToBars", () => {
  it("maps candles to achart bars with one-decimal rounded prices", () => {
    const input: Candle[] = [
      { t: 1000, o: 94200.14, h: 94210.86, l: 94190.05, c: 94205.45, v: 320 },
      { t: 2000, o: 94205.45, h: 94220.99, l: 94180.01, c: 94199.94, v: 410 },
    ];
    expect(candlesToBars(input)).toEqual([
      { time: 1000, open: 94200.1, high: 94210.9, low: 94190.1, close: 94205.5, volume: 320 },
      { time: 2000, open: 94205.5, high: 94221, low: 94180, close: 94199.9, volume: 410 },
    ]);
  });
});

describe("seriesToPoints", () => {
  it("rounds finite values and maps NaN, infinities and missing slots to null", () => {
    const data: Candle[] = [
      { t: 10, o: 1, h: 2, l: 1, c: 2, v: 1 },
      { t: 20, o: 1, h: 2, l: 1, c: 2, v: 1 },
      { t: 30, o: 1, h: 2, l: 1, c: 2, v: 1 },
      { t: 40, o: 1, h: 2, l: 1, c: 2, v: 1 },
      { t: 50, o: 1, h: 2, l: 1, c: 2, v: 1 },
    ];
    expect(seriesToPoints(data, [NaN, 100.26, Infinity, -Infinity])).toEqual([
      { time: 10, value: null },
      { time: 20, value: 100.3 },
      { time: 30, value: null },
      { time: 40, value: null },
      { time: 50, value: null },
    ]);
  });
});

describe("initialRange", () => {
  it("returns null when inputs cannot form a positive time span", () => {
    const sample = makeCandles({ count: 5, start: 1000, interval: 100 });
    expect(initialRange([], 800, 12, 8)).toBeNull();
    expect(initialRange(makeCandles({ count: 1 }), 800, 12, 8)).toBeNull();
    expect(initialRange(sample, 800, 0, 8)).toBeNull();
    expect(initialRange(sample, 800, -5, 8)).toBeNull();
    expect(initialRange(sample, 800, 12, -1)).toBeNull();
    expect(initialRange(makeCandles({ count: 3, start: 1000, interval: 0 }), 800, 12, 4)).toBeNull();
    expect(initialRange(makeCandles({ count: 3, start: 1000, interval: -100 }), 800, 12, 4)).toBeNull();
  });

  it("frames the rightmost visible bars with rightPad intervals", () => {
    const data = makeCandles({ count: 140, start: 1000, interval: 100 });
    // (1200 - 70) / 13 = 86.92 -> 87 bars, start index 53
    expect(initialRange(data, 1200, 13, 10)).toEqual({
      from: 1000 + 53 * 100,
      to: 1000 + 139 * 100 + 10 * 100,
    });
    // Narrow width clamps visible count up to 30 -> start index 110
    expect(initialRange(data, 200, 13, 4)).toEqual({
      from: 1000 + 110 * 100,
      to: 1000 + 139 * 100 + 4 * 100,
    });
    // Very wide width clamps visible count down to data.length -> start index 0
    expect(initialRange(data, 5000, 10, 0)).toEqual({
      from: 1000,
      to: 1000 + 139 * 100,
    });
    // Short series (< 30 bars) starts at bar 0
    const short = makeCandles({ count: 2, start: 500, interval: 50 });
    expect(initialRange(short, 600, 10, 2)).toEqual({ from: 500, to: 650 });
  });
});

describe("barIndexAt", () => {
  it("returns 0 for empty or single-bar data", () => {
    expect(barIndexAt([], 1000)).toBe(0);
    expect(barIndexAt(makeCandles({ count: 1, start: 1000 }), 5000)).toBe(0);
  });

  it("finds exact, nearest and clamped bar indices", () => {
    const data = makeCandles({ count: 5, start: 100, interval: 100 });
    expect(barIndexAt(data, 0)).toBe(0);
    expect(barIndexAt(data, 100)).toBe(0);
    expect(barIndexAt(data, 149)).toBe(0);
    expect(barIndexAt(data, 150)).toBe(1);
    expect(barIndexAt(data, 200)).toBe(1);
    expect(barIndexAt(data, 320)).toBe(2);
    expect(barIndexAt(data, 380)).toBe(3);
    expect(barIndexAt(data, 500)).toBe(4);
    expect(barIndexAt(data, 999)).toBe(4);
    // Equal timestamps resolve to the earliest matching bar.
    const dupes: Candle[] = [
      { t: 100, o: 1, h: 2, l: 1, c: 2, v: 1 },
      { t: 100, o: 1, h: 2, l: 1, c: 2, v: 1 },
      { t: 200, o: 1, h: 2, l: 1, c: 2, v: 1 },
    ];
    expect(barIndexAt(dupes, 100)).toBe(0);
  });
});
