import { describe, expect, it } from "vitest";
import {
  barWidth,
  finiteRange,
  fitPrices,
  hourStep,
  pxOr,
  niceStep,
  overlayAround,
  type FitInput,
  type Overlay,
} from "./scale.ts";

describe("steps", () => {
  it("rounds grid steps to 1, 2 or 5", () => {
    expect([1, 1.4, 1.5, 2.9, 3, 6.9, 7, 9].map((n) => niceStep(n))).toEqual([1, 1, 2, 2, 5, 5, 10, 10]);
    expect(niceStep(250)).toBe(200);
    expect(niceStep(70)).toBe(100);
    expect(niceStep(0.04)).toBeCloseTo(0.05, 12);
  });

  it("keeps candle bodies odd", () => {
    expect(barWidth(10, 0.7)).toBe(7);
    expect(barWidth(10, 0.8)).toBe(7);
    expect(barWidth(4, 0.75)).toBe(3);
    expect(barWidth(3, 0.7)).toBe(2);
    expect(barWidth(1, 0.5)).toBe(1);
  });

  it("spaces time labels at least 84 px apart", () => {
    expect([84, 83, 42, 41, 20, 14, 7, 6].map((n) => hourStep(n))).toEqual([1, 2, 2, 3, 6, 6, 12, 24]);
  });
});

describe("overlayAround", () => {
  it("adds clearance and reaches the left edge", () => {
    const box = { left: 60, right: 100, top: 20, bottom: 40 };
    expect(overlayAround(box, "top")).toEqual({ x0: 46, x1: 114, y0: 6, y1: 54, pos: "top" });
    expect(overlayAround({ ...box, left: 59 }, "bottom")).toEqual({
      x0: -1,
      x1: 114,
      y0: 6,
      y1: 54,
      pos: "bottom",
    });
  });
});

const topAt = (y1: number, x0 = 0, x1 = 10): Overlay => ({ x0, x1, y0: 10, y1: y1 + 10, pos: "top" });
const bottomAt = (y0: number): Overlay => ({ x0: 0, x1: 10, y0: y0 + 10, y1: 210, pos: "bottom" });

describe("fitPrices", () => {
  const base: FitInput = { lo: 1000, hi: 1100, top: 10, bottom: 210, overlays: [], bars: [], spacing: 4 };
  const fit = (overlays: Overlay[], bars = [{ x: 5, h: 1100, l: 1000 }]) =>
    fitPrices({ ...base, overlays, bars });

  it("uses the full height when nothing is in the way", () => {
    expect(fitPrices(base)).toEqual({ k: 2, base: 210 });
    expect(fit([topAt(50, 20, 30)])).toEqual({ k: 2, base: 210 });
  });

  it("keeps bars under a top overlay", () => {
    expect(fit([topAt(50)])).toEqual({ k: 1.5, base: 210 });
    const k = fit([topAt(40)]).k;
    expect(k).toBeLessThanOrEqual(1.6);
    expect(k).toBe(1.5999999999985448);
  });

  it("uses the highest high under the overlay", () => {
    const bars = [
      { x: 2, h: 1060, l: 1000 },
      { x: 8, h: 1100, l: 1010 },
    ];
    expect(fit([topAt(50)], bars)).toEqual({ k: 1.5, base: 210 });
    expect(fit([bottomAt(150)], bars)).toEqual({ k: 1.5, base: 160 });
  });

  it("counts bars that touch the overlay's edges", () => {
    expect(fit([topAt(50)], [{ x: -2, h: 1100, l: 1000 }]).k).toBe(1.5);
    expect(fit([topAt(50)], [{ x: 12, h: 1100, l: 1000 }]).k).toBe(1.5);
    expect(fit([topAt(50)], [{ x: -2.5, h: 1100, l: 1000 }]).k).toBe(2);
    expect(fit([topAt(50)], [{ x: 12.5, h: 1100, l: 1000 }]).k).toBe(2);
  });

  it("keeps bars over a bottom overlay", () => {
    expect(fit([bottomAt(150)])).toEqual({ k: 1.5, base: 160 });
  });

  it("drops bottom overlays that would squash the bars", () => {
    expect(fit([bottomAt(40)])).toEqual({ k: 2, base: 210 });
    expect(fit([topAt(50), bottomAt(40)])).toEqual({ k: 1.5, base: 210 });
    expect(fit([topAt(150), bottomAt(100)])).toEqual({ k: 0.5, base: 210 });
  });

  it("falls back to the full height when nothing fits", () => {
    expect(fit([topAt(250)])).toEqual({ k: 2, base: 210 });
    expect(fit([topAt(200), topAt(50, 20, 30)])).toEqual({ k: 0, base: 210 });
  });
});

describe("finiteRange", () => {
  it("spans the finite values", () => {
    expect(finiteRange([3, -2, 5])).toEqual({ lo: -2, hi: 5 });
  });

  it("skips warm-up NaNs and infinities", () => {
    expect(finiteRange([Number.NaN, 4, Infinity, 1, -Infinity])).toEqual({ lo: 1, hi: 4 });
  });

  it("widens a flat range", () => {
    expect(finiteRange([2, 2, Number.NaN])).toEqual({ lo: 1, hi: 3 });
  });

  it("gives a unit range when nothing is finite", () => {
    expect(finiteRange([Number.NaN])).toEqual({ lo: -1, hi: 1 });
    expect(finiteRange([])).toEqual({ lo: -1, hi: 1 });
  });
});

describe("pxOr", () => {
  it("reads px and plain numbers", () => {
    expect(pxOr("5px", 3)).toBe(5);
    expect(pxOr(" 2.5 ", 3)).toBe(2.5);
    expect(pxOr("12px", 3)).toBe(12);
    expect(pxOr("1.25px", 3)).toBe(1.25);
    expect(pxOr("0", 3)).toBe(0);
    expect(pxOr("-1px", 3)).toBe(-1);
  });

  it("falls back for other lengths", () => {
    expect(pxOr("0.25rem", 3)).toBe(3);
    expect(pxOr("calc(2px + 1px)", 3)).toBe(3);
    expect(pxOr("", 3)).toBe(3);
    expect(pxOr("5pxx", 3)).toBe(3);
    expect(pxOr("x5px", 3)).toBe(3);
    expect(pxOr("5.px", 3)).toBe(3);
  });
});
