// Words drawn in candlesticks, for the coming-soon page (src/pages/Soon.tsx). Each letter is a
// bitmap, and each column of it becomes one or two candles whose bodies cover the column's ink. A
// candle has one body, so a column with stacked strokes (the top and bottom of an "o") gets a
// candle per stroke, side by side. Vertical strokes come out as solid bars and horizontal ones as
// rows of short bodies. Seeded wicks just past each stroke and flat bars between letters make it
// a chart.
import { mulberry32, type Candle } from "./chart/data.ts";

/** Rows in a glyph: 0-5 rise above the x-height, 6-19 are the x-height, 20-25 hang below. */
export const glyphRows = 26;
/** The first row under the baseline. */
const baselineRow = 20;
/** Rows from the top of a capital to the baseline. */
export const capRows = baselineRow;

const blank = (width: number, rows: number): string[] =>
  Array.from({ length: rows }, () => ".".repeat(width));
const repeat = (row: string, rows: number): string[] => Array.from({ length: rows }, () => row);
/** A lowercase letter: `body` fills the x-height, `below` the rows under the baseline. */
const lower = (body: string[], below: string[] = []): string[] => {
  // Stryker disable next-line StringLiteral: every body has rows, so the fallback never applies
  const width = (body[0] ?? "").length;
  return [...blank(width, 6), ...body, ...below, ...blank(width, 6 - below.length)];
};

const quiet = (count: number): null[] => Array.from({ length: count }, () => null);

const glyphs: Record<string, readonly string[]> = {
  C: [
    "....######...",
    "..##......##.",
    ".##........##",
    ...repeat("##...........", 14),
    ".##........##",
    "..##......##.",
    "....######...",
    ...blank(13, 6),
  ],
  o: lower(["...####...", ".##....##.", ...repeat("##......##", 10), ".##....##.", "...####..."]),
  m: lower(["##.####..####..", "####..####...##", ...repeat("##.....##....##", 12)]),
  // The dot sits half a column right of the stem, so its candles stay together.
  i: [...blank(3, 2), ".##", ".##", ...blank(3, 2), ...repeat("##.", 14), ...blank(3, 6)],
  n: lower(["##.####..", "####..###", ...repeat("##.....##", 12)]),
  // A single-storey g: a bowl on a right stem that hooks back left under the baseline.
  g: lower(
    ["...####.##", ".##....###", ...repeat("##......##", 9), ".##....###", "...####.##", "........##"],
    ["........##", "........##", "........##", ".......##.", "..#####..."],
  ),
  s: lower([
    "..######..",
    ".##....##.",
    ...repeat("##........", 3),
    ".##.......",
    "..#####...",
    ".......##.",
    ...repeat("........##", 4),
    ".##....##.",
    "..######..",
  ]),
  " ": blank(6, glyphRows),
};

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

/**
 * The stroke each candle draws, or null for a flat bar. A glyph column is `per` candles, or one
 * per stroke where it has more strokes than that. Stacked strokes swap order every other column,
 * so each stroke's candles come in adjacent pairs. `per` + 1 flat bars go between letters.
 */
export function letterRuns(text: string, per = 2): Array<Run | null> {
  const out: Array<Run | null> = [];
  for (let i = 0; i < text.length; i++) {
    if (i > 0) out.push(...quiet(per + 1));
    const rows = glyph(text.charAt(i));
    // Stryker disable next-line StringLiteral: every glyph has rows, so the fallback never applies
    for (let x = 0; x < (rows[0] ?? "").length; x++) {
      const runs = runsOf(columnOf(rows, x));
      const order = x % 2 === 0 ? runs : runs.toReversed();
      for (let slot = 0; slot < Math.max(per, runs.length); slot++) {
        out.push(order[slot % order.length] ?? null);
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
  /** Candles per glyph column (letterRuns). */
  per?: number;
}

/**
 * `text` as candles. A stroke's candle has its body exactly over the stroke and wicks a little
 * past it; it's up when it sits higher than the bar before, so tops of letters come out up and
 * bottoms down. Flat bars sit on the baseline, small enough not to read as part of a letter.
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
    per = 2,
  } = options;
  const runs = [...quiet(lead), ...letterRuns(text, per), ...quiet(tail)];
  const price = (row: number) => base + (baselineRow - row) * unit;
  let before = base;
  return runs.map((run, i) => {
    const t = start + i * interval;
    if (run === null) {
      const o = base + (random() - 0.5) * 0.1 * unit;
      const c = i === runs.length - 1 ? base : base + (random() - 0.5) * 0.1 * unit;
      before = base;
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
    const up = (hi + lo) / 2 >= before;
    before = (hi + lo) / 2;
    return {
      t,
      o: up ? lo : hi,
      c: up ? hi : lo,
      h: hi + random() * 0.15 * unit,
      l: lo - random() * 0.15 * unit,
      v: Math.round(60 + (run.bottom - run.top + 1) * 12 + random() * 60),
    };
  });
}
