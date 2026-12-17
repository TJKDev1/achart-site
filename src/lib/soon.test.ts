import { describe, expect, it } from "vitest";
import { at } from "./chart/data.ts";
import { letterRuns } from "./lettering.ts";
import { candleToBar, soonPanes } from "./soon.ts";

const start = Date.UTC(2026, 11, 14);
const hour = 3_600_000;

describe("candleToBar", () => {
  it("maps short Candle keys to the engine's Bar fields and rounds fractional prices", () => {
    expect(candleToBar({ t: 10, o: 99.6, h: 110.4, l: 94.7, c: 105.2, v: 42 })).toEqual({
      time: 10,
      open: 100,
      high: 110,
      low: 95,
      close: 105,
      volume: 42,
    });
  });
});

describe("soonPanes on desktop", () => {
  it("puts Coming soon on one chart with a fixed time span and stem-sized start", () => {
    const panes = soonPanes({ phone: false });
    expect(panes).toHaveLength(1);
    const pane = at(panes, 0);

    expect(pane.word).toBe("Coming soon");
    const expectedCount = 2 + letterRuns("Coming soon").length + 2;
    expect(pane.bars).toHaveLength(expectedCount);
    expect(pane.initialCount).toBe(4);
    expect(pane.range).toEqual({
      from: start,
      to: start + (expectedCount - 1) * hour,
    });
    // The fourth bar (index 3) is part of C's first stem, above the 100,000 baseline.
    expect(at(pane.bars, 3).close).toBeGreaterThan(101_000);
    expect(at(pane.bars, 0).close).toBeCloseTo(100_000, -2);
  });

  it("shows every bar on frame zero when reduced motion is on", () => {
    const [desktop] = soonPanes({ phone: false, reducedMotion: true });
    expect(desktop?.initialCount).toBe(desktop?.bars.length);
  });
});

describe("soonPanes on a phone", () => {
  it("stacks Coming and soon with equal bar counts and centred padding", () => {
    const panes = soonPanes({ phone: true });
    expect(panes).toHaveLength(2);
    const top = at(panes, 0);
    const bottom = at(panes, 1);

    expect(top.word).toBe("Coming");
    expect(bottom.word).toBe("soon");
    const comingWidth = letterRuns("Coming").length;
    const soonWidth = letterRuns("soon").length;
    const expectedCount = 2 + comingWidth + 2;
    const spare = comingWidth - soonWidth;

    expect(top.bars).toHaveLength(expectedCount);
    expect(bottom.bars).toHaveLength(expectedCount);
    expect(top.initialCount).toBe(4);
    expect(bottom.initialCount).toBe(2 + Math.floor(spare / 2) + 2);
    // Second pane starts immediately after the first pane's bars.
    expect(bottom.range.from).toBe(start + expectedCount * hour);
    expect(bottom.range.to).toBe(start + (expectedCount * 2 - 1) * hour);
    // First letter stem of "soon" starts at bottom.initialCount - 2.
    expect(at(bottom.bars, bottom.initialCount - 1).close).toBeGreaterThan(100_500);
    expect(at(bottom.bars, bottom.initialCount - 3).close).toBeLessThan(100_100);
  });

  it("shows every bar on frame zero when reduced motion is on", () => {
    const [top, bottom] = soonPanes({ phone: true, reducedMotion: true });
    expect(top?.initialCount).toBe(top?.bars.length);
    expect(bottom?.initialCount).toBe(bottom?.bars.length);
  });
});
