import { describe, expect, it } from "vitest";
import { at, makeCandles, mulberry32 } from "./data.ts";

describe("mulberry32", () => {
  it("gives the same numbers for a seed", () => {
    const random = mulberry32(42);
    expect([random(), random(), random()]).toEqual([
      0.6011037519201636, 0.44829055899754167, 0.8524657934904099,
    ]);
  });

  it("stays in [0, 1) for any seed", () => {
    for (const seed of [-1, 0, 1, 2 ** 31, 2 ** 32 - 1]) {
      const random = mulberry32(seed);
      for (let i = 0; i < 200; i++) {
        const n = random();
        expect(n).toBeGreaterThanOrEqual(0);
        expect(n).toBeLessThan(1);
      }
    }
  });
});

describe("makeCandles", () => {
  it("makes the sample series by default", () => {
    const candles = makeCandles();
    expect(candles).toHaveLength(140);
    expect(candles[0]).toEqual({
      t: Date.UTC(2026, 11, 4),
      o: 94200,
      h: 94369.12949633785,
      l: 93978.3588936925,
      c: 94252.57395099849,
      v: 406,
    });
    expect(candles[90]?.c).toBe(94697.2048366572);
    expect(candles[91]?.c).toBe(94477.29921247314);
    expect(candles.at(-1)).toEqual({
      t: Date.UTC(2026, 11, 4) + 139 * 3600e3,
      o: 96279.54638439743,
      h: 96676.80742083328,
      l: 96124.96286063036,
      c: 96631.91058661068,
      v: 360,
    });
  });

  it("takes options", () => {
    const candles = makeCandles({ count: 3, seed: 7, start: 1000, open: 50, interval: 60 });
    expect(candles.map((c) => c.t)).toEqual([1000, 1060, 1120]);
    expect(candles[0]?.o).toBe(50);
    expect(makeCandles({ count: 3, seed: 8, start: 1000, open: 50, interval: 60 })).not.toEqual(candles);
  });

  it("makes bars that hold together", () => {
    const candles = makeCandles();
    for (const c of candles) {
      expect(c.h).toBeGreaterThanOrEqual(Math.max(c.o, c.c));
      expect(c.l).toBeLessThanOrEqual(Math.min(c.o, c.c));
      expect(Number.isInteger(c.v)).toBe(true);
    }
    expect(candles.slice(1).map((c) => c.o)).toEqual(candles.slice(0, -1).map((c) => c.c));
  });
});

describe("at", () => {
  it("reads in range and throws outside it", () => {
    expect(at(["a", "b"], 1)).toBe("b");
    expect(() => at(["a", "b"], 2)).toThrow(new RangeError("index 2 is outside 0..1"));
    expect(() => at(["a"], -1)).toThrow(RangeError);
  });
});
