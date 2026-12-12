import { describe, expect, it } from "vitest";
import { at } from "./chart/data.ts";
import { capRows, glyph, glyphRows, letterCandles, letterRuns, runsOf } from "./lettering.ts";

/** Returns `values` in turn, round and round. */
function sequence(values: readonly number[]): () => number {
  let i = 0;
  return () => values[i++ % values.length] ?? 0;
}

const row = (top: number, bottom = top) => ({ top, bottom });
const hour = (h: number) => Date.UTC(2026, 11, 14, h);

describe("glyph", () => {
  const letters = ["C", "o", "m", "i", "n", "g", "s", " "];

  it("draws each letter of the page's words on a rectangle of glyphRows rows", () => {
    expect(glyphRows).toBe(26);
    expect(capRows).toBe(20);
    for (const letter of letters) {
      const rows = glyph(letter);
      expect(rows).toHaveLength(glyphRows);
      for (const line of rows) expect(line).toMatch(/^[#.]+$/u);
      expect(new Set(rows.map((line) => line.length)).size).toBe(1);
    }
  });

  it("draws the letters as they look", () => {
    expect(Object.fromEntries(letters.map((letter) => [letter, glyph(letter).join("\n")]))).toMatchSnapshot();
  });

  it("refuses a letter it has no glyph for", () => {
    expect(() => glyph("x")).toThrow('no candle glyph for "x"');
  });
});

describe("runsOf", () => {
  it("finds each stroke in a column, top to bottom", () => {
    expect(runsOf("")).toEqual([]);
    expect(runsOf("...")).toEqual([]);
    expect(runsOf("#")).toEqual([row(0)]);
    expect(runsOf("##")).toEqual([row(0, 1)]);
    expect(runsOf(".##..#")).toEqual([row(1, 2), row(5)]);
    expect(runsOf("#.#")).toEqual([row(0), row(2)]);
  });
});

describe("letterRuns", () => {
  const stem = row(6, 19);
  const dot = row(2, 3);

  it("gives each glyph column `per` candles, or one per stroke where it has more", () => {
    expect(letterRuns("i")).toEqual([stem, stem, stem, dot, dot, dot]);
    expect(letterRuns("i", 1)).toEqual([stem, stem, dot, dot]);
    expect(letterRuns("g", 1)).toHaveLength(22);
    expect(letterRuns("g", 1)).toContainEqual(row(24));
  });

  it("swaps stacked strokes every other column, so each stroke's candles pair up", () => {
    const [left, inner, top, bottom, edge, floor] = [
      row(8, 17),
      row(7, 18),
      row(7),
      row(18),
      row(6),
      row(19),
    ];
    expect(letterRuns("o", 1)).toEqual([
      left,
      inner,
      top,
      bottom,
      floor,
      edge,
      edge,
      floor,
      floor,
      edge,
      edge,
      floor,
      bottom,
      top,
      inner,
      left,
    ]);
  });
});

describe("letterRuns' gaps", () => {
  const stem = row(6, 19);
  const dot = row(2, 3);

  it("put per + 1 flat bars between letters", () => {
    expect(letterRuns("ii", 1)).toEqual([stem, stem, dot, dot, null, null, stem, stem, dot, dot]);
    expect(letterRuns("ii").slice(6, 9)).toEqual([null, null, null]);
    expect(letterRuns(" ", 1)).toEqual(Array.from({ length: 6 }, () => null));
    expect(letterRuns(" ")).toHaveLength(12);
  });

  it("spells the page's words", () => {
    expect(letterRuns("Coming soon")).toHaveLength(252);
    const runs = letterRuns("Coming soon").filter((run) => run !== null);
    expect(Math.min(...runs.map((run) => run.top))).toBe(0);
    expect(Math.max(...runs.map((run) => run.bottom))).toBe(glyphRows - 2);
  });
});

describe("letterCandles", () => {
  const base = 100_000;

  it("is the same every time, with flat bars around the letters", () => {
    const candles = letterCandles("Coming soon");
    expect(candles).toEqual(letterCandles("Coming soon"));
    expect(candles).toHaveLength(6 + 252 + 4);
    expect(at(candles, 0).t).toBe(hour(0));
    expect(at(candles, 1).t).toBe(hour(1));
    expect(candles.at(-1)?.c).toBe(base);
  });

  it("puts each stroke's body exactly over it, up when higher than the bar before", () => {
    const high = letterCandles("i", { lead: 0, tail: 0, random: () => 1 });
    expect(high[0]).toEqual({ t: hour(0), o: base, c: base + 1400, h: base + 1415, l: base - 15, v: 288 });
    const [low] = letterCandles("i", { lead: 0, tail: 0, random: () => 0 });
    expect(low).toEqual({ t: hour(0), o: base, c: base + 1400, h: base + 1400, l: base, v: 228 });
    const o = letterCandles("o", { lead: 0, tail: 0, per: 1, random: () => 1 });
    expect(o[3]).toEqual({ t: hour(3), o: base + 200, c: base + 100, h: base + 215, l: base + 85, v: 132 });
  });

  it("keeps a stroke's next candle up when it sits level with the one before", () => {
    const o = letterCandles("o", { lead: 0, tail: 0, per: 1 });
    expect(at(o, 1).c).toBeGreaterThan(at(o, 1).o);
  });

  it("moves the letters with the base and unit", () => {
    const [stem] = letterCandles("i", { lead: 0, tail: 0, base: 50, unit: 2, random: () => 0 });
    expect(stem).toMatchObject({ o: 50, c: 78, h: 78, l: 50 });
    expect(letterCandles("i", { lead: 2, tail: 3 })).toHaveLength(11);
  });
});

describe("letterCandles' flat bars", () => {
  const base = 100_000;

  it("sit on the baseline, the last one closing on it", () => {
    const options = { lead: 0, tail: 0, start: 0, interval: 60 };
    const [bar, second] = letterCandles(" ", { ...options, random: sequence([1, 0, 0.4, 0.8, 0.5]) });
    expect(bar?.t).toBe(0);
    expect(second?.t).toBe(60);
    expect(bar?.o).toBeCloseTo(base + 5);
    expect(bar?.c).toBeCloseTo(base - 5);
    expect(bar?.h).toBeCloseTo(base + 9);
    expect(bar?.l).toBeCloseTo(base - 13);
    expect(bar?.v).toBe(40);
    const flat = letterCandles(" ", { ...options, random: sequence([0, 1, 1, 0, 0]) });
    expect(flat[0]?.o).toBeCloseTo(base - 5);
    expect(flat[0]?.c).toBeCloseTo(base + 5);
    expect(flat[0]?.h).toBeCloseTo(base + 15);
    expect(flat[0]?.l).toBeCloseTo(base - 5);
    expect(flat.at(-1)?.c).toBe(base);
  });
});
