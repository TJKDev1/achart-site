import { describe, expect, it } from "vitest";
import { at } from "./chart/data.ts";
import { glyph, glyphRows, letterCandles, letterRuns, runsOf } from "./lettering.ts";

/** Returns `values` in turn, round and round. */
function sequence(values: readonly number[]): () => number {
  let i = 0;
  return () => values[i++ % values.length] ?? 0;
}

describe("glyph", () => {
  const letters = ["C", "o", "m", "i", "n", "g", "s", " "];

  it("draws each letter of the page's words on a rectangle of glyphRows rows", () => {
    for (const letter of letters) {
      const rows = glyph(letter);
      expect(rows).toHaveLength(glyphRows);
      for (const row of rows) expect(row).toMatch(/^[#.]+$/u);
      expect(new Set(rows.map((row) => row.length)).size).toBe(1);
    }
  });

  it("draws the letters as they look", () => {
    expect(Object.fromEntries(letters.map((letter) => [letter, glyph(letter).join("\n")]))).toMatchSnapshot();
  });
});

describe("runsOf", () => {
  it("finds each stroke in a column, top to bottom", () => {
    expect(runsOf("")).toEqual([]);
    expect(runsOf("...")).toEqual([]);
    expect(runsOf("#")).toEqual([{ top: 0, bottom: 0 }]);
    expect(runsOf("##")).toEqual([{ top: 0, bottom: 1 }]);
    expect(runsOf(".##..#")).toEqual([
      { top: 1, bottom: 2 },
      { top: 5, bottom: 5 },
    ]);
    expect(runsOf("#.#")).toEqual([
      { top: 0, bottom: 0 },
      { top: 2, bottom: 2 },
    ]);
  });
});

describe("letterRuns", () => {
  const dot = { top: 2, bottom: 2 };
  const stem = { top: 4, bottom: 9 };

  it("gives each glyph column two candles, taking turns between its strokes", () => {
    expect(letterRuns("i")).toEqual([dot, stem]);
    const side = { top: 4, bottom: 8 };
    const top = { top: 3, bottom: 3 };
    const bottom = { top: 9, bottom: 9 };
    expect(letterRuns("o")).toEqual([side, side, top, bottom, top, bottom, top, bottom, side, side]);
  });

  it("puts a column of quiet bars between letters", () => {
    expect(letterRuns("ii")).toEqual([dot, stem, null, null, dot, stem]);
    expect(letterRuns(" ")).toEqual([null, null, null, null, null, null]);
  });

  it("gives three candles to each shared column of a letter with three strokes in one", () => {
    const s = letterRuns("s");
    expect(s).toHaveLength(5 * 3);
    expect(s.slice(0, 6)).toEqual([
      { top: 4, bottom: 5 },
      { top: 9, bottom: 9 },
      { top: 4, bottom: 5 },
      { top: 3, bottom: 3 },
      { top: 6, bottom: 6 },
      { top: 9, bottom: 9 },
    ]);
    expect(letterRuns("m")).toHaveLength(14);
    expect(letterRuns("m").every((run) => run !== null)).toBe(true);
  });

  it("spells the page's words", () => {
    expect(letterRuns("Coming soon")).toHaveLength(133);
    expect(letterRuns("C")[0]).toEqual({ top: 1, bottom: 8 });
    expect(letterRuns("g").at(-1)).toEqual({ top: 3, bottom: 11 });
    const runs = letterRuns("Coming soon").filter((run) => run !== null);
    expect(Math.min(...runs.map((run) => run.top))).toBe(0);
    expect(Math.max(...runs.map((run) => run.bottom))).toBe(glyphRows - 1);
  });

  it("refuses a letter it has no glyph for", () => {
    expect(() => letterRuns("Cx")).toThrow('no candle glyph for "x"');
  });
});

describe("letterCandles", () => {
  const base = 100_000;
  const unit = 100;

  it("is the same every time, with quiet bars around the letters", () => {
    const candles = letterCandles("Coming soon");
    expect(candles).toEqual(letterCandles("Coming soon"));
    expect(candles).toHaveLength(6 + 133 + 4);
    expect(candles[0]?.t).toBe(Date.UTC(2026, 11, 14));
    expect(candles[1]?.t).toBe(Date.UTC(2026, 11, 14, 1));
    expect(candles.at(-1)?.c).toBe(base);
  });

  it("puts each stroke's body exactly over it, up when higher than the bar before", () => {
    const [dot, stem] = letterCandles("i", { lead: 0, tail: 0, random: () => 1 });
    expect(dot).toEqual({
      t: Date.UTC(2026, 11, 14),
      o: base + 7 * unit,
      c: base + 8 * unit,
      h: base + 815,
      l: base + 685,
      v: 145,
    });
    expect(stem).toEqual({
      t: Date.UTC(2026, 11, 14, 1),
      o: base + 6 * unit,
      c: base,
      h: base + 615,
      l: base - 15,
      v: 270,
    });
    const [low] = letterCandles("i", { lead: 0, tail: 0, random: () => 0 });
    expect(low).toEqual({
      t: Date.UTC(2026, 11, 14),
      o: base + 700,
      c: base + 800,
      h: base + 800,
      l: base + 700,
      v: 85,
    });
  });

  it("keeps a stem's second candle up", () => {
    const candles = letterCandles("o", { lead: 0, tail: 0 });
    expect(at(candles, 0).c).toBeGreaterThan(at(candles, 0).o);
    expect(at(candles, 1).c).toBeGreaterThan(at(candles, 1).o);
  });
});

describe("letterCandles' quiet bars", () => {
  const base = 100_000;
  const unit = 100;

  it("sit on the baseline, the last one closing on it", () => {
    const [bar, last] = letterCandles(" ", {
      lead: 0,
      tail: 0,
      base,
      unit,
      start: 0,
      interval: 60,
      random: sequence([1, 0, 0.4, 0.8, 0.5]),
    });
    expect(bar?.t).toBe(0);
    expect(last?.t).toBe(60);
    expect(bar?.o).toBeCloseTo(base + 10);
    expect(bar?.c).toBeCloseTo(base - 10);
    expect(bar?.h).toBeCloseTo(base + 20);
    expect(bar?.l).toBeCloseTo(base - 30);
    expect(bar?.v).toBe(40);
    const quiet = letterCandles(" ", { lead: 0, tail: 0, random: sequence([0, 1, 1, 0, 0]) });
    expect(quiet[0]?.o).toBeCloseTo(base - 10);
    expect(quiet[0]?.c).toBeCloseTo(base + 10);
    expect(quiet[0]?.h).toBeCloseTo(base + 35);
    expect(quiet[0]?.l).toBeCloseTo(base - 10);
    expect(quiet.at(-1)?.c).toBe(base);
  });

  it("moves the letters with the base and unit", () => {
    const [dot] = letterCandles("i", { lead: 0, tail: 0, base: 50, unit: 2, random: () => 0 });
    expect(dot).toMatchObject({ o: 64, c: 66, h: 66, l: 64 });
    expect(letterCandles("i", { lead: 2, tail: 3 })).toHaveLength(7);
  });
});
