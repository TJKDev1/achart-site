// Words drawn in candlesticks, for the coming-soon page (src/pages/Soon.tsx). Each letter is a
// bitmap one column per stroke wide, and each column becomes two candles whose bodies cover its
// ink, so every stem is two candles. A candle has one body, so where a column has stacked strokes
// (the top and bottom of an "o") its candles take one stroke each, in turn. Every stroke is an
// up candle; flat bars on the baseline space the letters, round ones a little closer.
import { mulberry32, type Candle } from "./chart/data.ts";

/** Rows in a glyph: 0-5 rise above the x-height, 6-19 are the x-height, 20-25 hang below. */
export const glyphRows = 26;
/** The first row under the baseline. */
const baselineRow = 20;
/** Rows from the top of a capital to the baseline. */
export const capRows = baselineRow;
/** Candles per glyph column. */
const perColumn = 2;

const blank = (width: number, rows: number): string[] =>
  Array.from({ length: rows }, () => ".".repeat(width));
const repeat = (row: string, rows: number): string[] => Array.from({ length: rows }, () => row);
/** A lowercase letter: `body` fills the x-height, `below` the rows under the baseline. */
function lower(body: readonly string[], below: readonly string[] = []): string[] {
  // Stryker disable next-line StringLiteral: every body has rows, so the fallback never applies
  const width = (body[0] ?? "").length;
  return [...blank(width, 6), ...body, ...below, ...blank(width, 6 - below.length)];
}
const quiet = (count: number): null[] => Array.from({ length: count }, () => null);

const glyphs: Record<string, readonly string[]> = {
  C: [".####.", "#....#", ...repeat("#.....", 16), "#....#", ".####.", ...blank(6, 6)],
  o: lower([".###.", ...repeat("#...#", 12), ".###."]),
  m: lower(["###.##.", ...repeat("#..#..#", 13)]),
  // The dot can't sit over the stem: a bar has one body. It sits just right of it instead.
  i: [...blank(2, 2), ".#", ".#", ...blank(2, 2), ...repeat("#.", 14), ...blank(2, 6)],
  n: lower(["####.", ...repeat("#...#", 13)]),
  // A single-storey g: the bowl's right side is the stem, which hooks left under the baseline.
  // Ends of strokes stay out of stem columns, so every stem is the same two candles.
  g: lower([".####", ...repeat("#...#", 12), ".####"], ["....#", "....#", "....#", ".###."]),
  s: lower([".###.", ...repeat("#....", 4), ".###.", ...repeat("....#", 7), ".###."]),
  " ": blank(3, glyphRows),
};

/** Letters whose sides are round, spaced a candle closer on each round side. */
const round = new Set(["C", "o", "g", "s"]);

/** A vertical stroke: its first and last rows. */
export interface Run {
  top: number;
  bottom: number;
}

/** The strokes in one column of a glyph, `#` for ink, top to bottom. */
export function runsOf(column: string): Run[] {
  const runs: Run[] = [];
  let top = -1;
  // One row past the end, so a stroke that reaches the bottom ends too.
  for (let row = 0; row <= column.length; row++) {
    const ink = column.charAt(row) === "#";
    if (ink && top < 0) top = row;
    if (!ink && top >= 0) {
      runs.push({ top, bottom: row - 1 });
      top = -1;
    }
  }
  return runs;
}

/** A letter's bitmap: `glyphRows` rows of `#` for ink and `.` for paper. */
export function glyph(letter: string): readonly string[] {
  const rows = glyphs[letter];
  if (rows === undefined) throw new Error(`no candle glyph for "${letter}"`);
  return rows;
}

/** One column of a glyph, top to bottom. */
const columnOf = (rows: readonly string[], x: number): string => rows.map((row) => row.charAt(x)).join("");

/** Flat bars between two letters: four, less one for each round side facing the gap. */
export function gapBetween(left: string, right: string): number {
  return 4 - (round.has(left) ? 1 : 0) - (round.has(right) ? 1 : 0);
}

/**
 * The stroke each candle draws, or null for a flat bar. A glyph column is two candles, or one
 * per stroke where it has more than two, and stacked strokes take the column's candles in turn.
 */
export function letterRuns(text: string): Array<Run | null> {
  const out: Array<Run | null> = [];
  for (let i = 0; i < text.length; i++) {
    const letter = text.charAt(i);
    if (i > 0) out.push(...quiet(gapBetween(text.charAt(i - 1), letter)));
    const rows = glyph(letter);
    // Stryker disable next-line StringLiteral: every glyph has rows, so the fallback never applies
    for (let x = 0; x < (rows[0] ?? "").length; x++) {
      const runs = runsOf(columnOf(rows, x));
      for (let slot = 0; slot < Math.max(perColumn, runs.length); slot++) {
        out.push(runs[slot % runs.length] ?? null);
      }
    }
  }
  return out;
}

export interface LetteringOptions {
  /** Where the wicks' and flat bars' texture comes from. Seeded, so the page looks the same each time. */
  random?: () => number;
  /** The first bar's open time, and the time between bars. */
  start?: number;
  interval?: number;
  /** The price at the baseline, and the price a glyph row spans. */
  base?: number;
  unit?: number;
  /** Flat bars before the first letter and after the last. */
  lead?: number;
  tail?: number;
}

/**
 * `text` as candles. A stroke's candle is an up candle with its body exactly over the stroke and
 * wicks a hair past it. Flat bars sit on the baseline, too small to read as part of a letter.
 */
export function letterCandles(text: string, options: LetteringOptions = {}): Candle[] {
  const {
    random = mulberry32(7),
    start = Date.UTC(2026, 11, 14),
    interval = 3600e3,
    base = 100_000,
    unit = 100,
    lead = 6,
    tail = 4,
  } = options;
  const runs = [...quiet(lead), ...letterRuns(text), ...quiet(tail)];
  const price = (row: number) => base + (baselineRow - row) * unit;
  return runs.map((run, i) => {
    const t = start + i * interval;
    if (run === null) {
      const o = base + (random() - 0.5) * 0.1 * unit;
      const c = i === runs.length - 1 ? base : base + (random() - 0.5) * 0.1 * unit;
      return {
        t,
        o,
        c,
        h: Math.max(o, c) + random() * 0.1 * unit,
        l: Math.min(o, c) - random() * 0.1 * unit,
        v: Math.round(20 + random() * 40),
      };
    }
    const hi = price(run.top);
    const lo = price(run.bottom + 1);
    return {
      t,
      o: lo,
      c: hi,
      h: hi + random() * 0.08 * unit,
      l: lo - random() * 0.08 * unit,
      v: Math.round(60 + (run.bottom - run.top + 1) * 12 + random() * 60),
    };
  });
}
