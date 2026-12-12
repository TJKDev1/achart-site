import { describe, expect, it } from "vitest";
import { makeCandles, type Candle } from "./data.ts";
import { readoutValues } from "./readout.ts";

const bar = (o: number, c: number): Candle => ({
  t: 0,
  o,
  h: Math.max(o, c) + 1,
  l: Math.min(o, c) - 1,
  c,
  v: 5,
});

describe("readoutValues", () => {
  const candles = makeCandles();

  it("shows the last bar by default", () => {
    expect(readoutValues(candles)).toEqual({
      last: "96,631.9",
      change: "+1.92%",
      changeUp: true,
      ohlc: { o: "96,279.5", h: "96,676.8", l: "96,125.0", c: "96,631.9", v: "360", up: true },
    });
  });

  it("follows the hovered bar and the end", () => {
    expect(readoutValues(candles, 10, 20)).toEqual({
      last: "95,141.3",
      change: "+0.94%",
      changeUp: true,
      ohlc: { o: "94,455.8", h: "94,623.7", l: "94,297.8", c: "94,352.3", v: "297", up: false },
    });
  });

  it("measures the change over 24 bars", () => {
    const data = [
      ...Array.from({ length: 5 }, () => bar(100, 100)),
      ...Array.from({ length: 25 }, () => bar(100, 110)),
    ];
    expect(readoutValues(data, 29, 29).change).toBe("+0.00%");
    expect(readoutValues(data, 28, 28).change).toBe("+10.00%");
    expect(readoutValues([bar(100, 100), bar(100, 90)]).change).toBe("−10.00%");
    expect(readoutValues([bar(100, 100), bar(100, 90)]).changeUp).toBe(false);
  });

  it("counts a flat change and a flat bar as up", () => {
    const flat = readoutValues([bar(100, 100), bar(100, 100)]);
    expect(flat.changeUp).toBe(true);
    expect(flat.ohlc.up).toBe(true);
  });
});
