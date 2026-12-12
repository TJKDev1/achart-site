import { describe, expect, it } from "vitest";
import { at } from "./chart/data.ts";
import { capRows, gapBetween, glyph, glyphRows, letterCandles, letterRuns, runsOf } from "./lettering.ts";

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

describe("gapBetween", () => {
  it("spaces letters four flat bars apart, one closer for each round side", () => {
    expect(gapBetween("m", "n")).toBe(4);
    expect(gapBetween("o", "n")).toBe(3);
    expect(gapBetween("n", "o")).toBe(3);
    expect(gapBetween("o", "o")).toBe(2);
    expect(gapBetween("C", "g")).toBe(2);
    expect(gapBetween(" ", "s")).toBe(3);
  });
});

describe("letterRuns", () => {
  const stem = row(6, 19);
  const dot = row(2, 3);

  it("gives each glyph column two candles, one per stroke in turn where strokes stack", () => {
    expect(letterRuns("i")).toEqual([stem, stem, dot, dot]);
    const [side, top, bottom] = [row(7, 18), row(6), row(19)];
    expect(letterRuns("o")).toEqual([side, side, top, bottom, top, bottom, top, bottom, side, side]);
  });

  it("gives a column with three strokes a candle for each", () => {
    expect(letterRuns("s")).toHaveLength(13);
    expect(letterRuns("s").slice(2, 5)).toEqual([row(6), row(11), row(19)]);
    expect(letterRuns("g")).toHaveLength(13);
    expect(letterRuns("g")).toContainEqual(row(23));
  });

  it("puts flat bars between letters", () => {
    expect(letterRuns("ii").slice(2, 10)).toEqual([dot, dot, null, null, null, null, stem, stem]);
    expect(letterRuns("oo").slice(8, 14)).toEqual([
      row(7, 18),
      row(7, 18),
      null,
      null,
      row(7, 18),
      row(7, 18),
    ]);
    expect(letterRuns(" ")).toEqual(Array.from({ length: 6 }, () => null));
  });

  it("spells the page's words", () => {
    expect(letterRuns("Coming soon")).toHaveLength(141);
    const runs = letterRuns("Coming soon").filter((run) => run !== null);
    expect(Math.min(...runs.map((run) => run.top))).toBe(0);
    expect(Math.max(...runs.map((run) => run.bottom))).toBe(glyphRows - 3);
  });
});

describe("letterCandles", () => {
  const base = 100_000;

  it("is the same every time, with flat bars around the letters", () => {
    const candles = letterCandles("Coming soon");
    expect(candles).toEqual(letterCandles("Coming soon"));
    expect(candles).toHaveLength(6 + 141 + 4);
    expect(at(candles, 0).t).toBe(hour(0));
    expect(at(candles, 1).t).toBe(hour(1));
    expect(candles.at(-1)?.c).toBe(base);
  });

  it("draws every stroke as an up candle with its body exactly over it", () => {
    const high = letterCandles("i", { lead: 0, tail: 0, random: () => 1 });
    expect(high[0]).toEqual({ t: hour(0), o: base, c: base + 1400, h: base + 1408, l: base - 8, v: 288 });
    expect(high[2]).toEqual({
      t: hour(2),
      o: base + 1600,
      c: base + 1800,
      h: base + 1808,
      l: base + 1592,
      v: 144,
    });
    const [low] = letterCandles("i", { lead: 0, tail: 0, random: () => 0 });
    expect(low).toEqual({ t: hour(0), o: base, c: base + 1400, h: base + 1400, l: base, v: 228 });
  });

  it("moves the letters with the base and unit", () => {
    const [first] = letterCandles("i", { lead: 0, tail: 0, base: 50, unit: 2, random: () => 0 });
    expect(first).toMatchObject({ o: 50, c: 78, h: 78, l: 50 });
    expect(letterCandles("i", { lead: 2, tail: 3 })).toHaveLength(9);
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
