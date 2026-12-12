// Words drawn in candlesticks, for the coming-soon page (src/pages/Soon.tsx). Each letter is a
// small bitmap, and each column of it becomes two candles whose bodies cover the column's ink.
// A candle has one body, so where a column has several strokes (the top and bottom of an "o") its
// candles take turns: vertical strokes come out as tall bodies, horizontal ones as rows of short
// candles. A letter with three strokes in a column ("s", "g") gets three candles in such columns,
// or each stroke would show too rarely to read. Seeded wicks just past each stroke and quiet bars between
// letters make it a chart.
import { mulberry32, type Candle } from "./chart/data.ts";

/** Rows in a glyph: 0-2 rise above the x-height, 3-9 are the x-height, 10-12 hang below. */
export const glyphRows = 13;
/** The first row under the baseline. */
const baselineRow = 10;

const blank = (width: number, rows: number): string[] =>
  Array.from({ length: rows }, () => ".".repeat(width));
const lower = (width: number, body: string[], below: string[] = blank(width, 3)): string[] => [
  ...blank(width, 3),
  ...body,
  ...below,
];

const glyphs: Record<string, readonly string[]> = {
  C: [
    ".####.",
    "#....#",
    "#.....",
    "#.....",
    "#.....",
    "#.....",
    "#.....",
    "#.....",
    "#....#",
    ".####.",
    ...blank(6, 3),
  ],
  o: lower(5, [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."]),
  m: lower(7, [".##.##.", "#..#..#", "#..#..#", "#..#..#", "#..#..#", "#..#..#", "#..#..#"]),
  i: [".", ".", "#", ".", "#", "#", "#", "#", "#", "#", ".", ".", "."],
  n: lower(5, [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", "#...#"]),
  g: lower(5, [".####", "#...#", "#...#", "#...#", ".####", "....#", "....#"], ["....#", "#...#", ".###."]),
  s: lower(5, [".####", "#....", "#....", ".###.", "....#", "....#", "####."]),
  " ": blank(3, glyphRows),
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
 * The stroke each candle draws, or null for a quiet bar. A glyph column is two candles. In a
 * letter with three strokes in some column, every column with more than one gets three, so the
 * strokes keep an even rhythm. One column of quiet bars goes between letters. In a column with
 * several strokes, each candle takes the one drawn longest ago in that letter.
 */
export function letterRuns(text: string): Array<Run | null> {
  const out: Array<Run | null> = [];
  for (let i = 0; i < text.length; i++) {
    if (i > 0) out.push(null, null);
    const rows = glyph(text.charAt(i));
    // Stryker disable next-line StringLiteral: every glyph has rows, so the fallback never applies
    const columns = Array.from({ length: (rows[0] ?? "").length }, (_, x) => runsOf(columnOf(rows, x)));
    const crowded = Math.max(2, ...columns.map((runs) => runs.length));
    const drawn = new Map<number, number>();
    for (const runs of columns) {
      const slots = runs.length > 1 ? crowded : 2;
      for (let slot = 0; slot < slots; slot++) {
        const run = runs.reduce<Run | null>(
          (best, r) => (best === null || (drawn.get(r.top) ?? -1) < (drawn.get(best.top) ?? -1) ? r : best),
          null,
        );
        if (run !== null) drawn.set(run.top, out.length);
        out.push(run);
      }
    }
  }
  return out;
}

const quiet = (count: number): null[] => Array.from({ length: count }, () => null);

export interface LetteringOptions {
  /** Where the wicks' and quiet bars' texture comes from. Seeded, so the page looks the same each time. */
  random?: () => number;
  /** The first bar's open time, and the time between bars. */
  start?: number;
  interval?: number;
  /** The price at the baseline, and the price a glyph row spans. */
  base?: number;
  unit?: number;
  /** Quiet bars before the first letter and after the last. */
  lead?: number;
  tail?: number;
}

/**
 * `text` as candles. A stroke's candle has its body exactly over the stroke and wicks a little
 * past it; it's up when it sits higher than the bar before, so tops of letters come out up and
 * bottoms down. Quiet bars sit on the baseline.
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
  let before = base;
  return runs.map((run, i) => {
    const t = start + i * interval;
    if (run === null) {
      const o = base + (random() - 0.5) * 0.2 * unit;
      const c = i === runs.length - 1 ? base : base + (random() - 0.5) * 0.2 * unit;
      before = base;
      return {
        t,
        o,
        c,
        h: Math.max(o, c) + random() * 0.25 * unit,
        l: Math.min(o, c) - random() * 0.25 * unit,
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
      v: Math.round(60 + (run.bottom - run.top + 1) * 25 + random() * 60),
    };
  });
}
