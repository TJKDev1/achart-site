// Small static charts: thumbnails, sparklines, window previews. No axes, no interaction.
import { mulberry32, type Candle } from "../lib/chart/data.ts";
import { val, type Series } from "../lib/chart/studies.ts";

export interface MiniPalette {
  bg: string;
  grid: string;
  up: string;
  down: string;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Canvas2D {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
}

/** Sizes a canvas's backing store to its CSS box (or `height`) and returns a context in CSS pixels. */
export function fitCanvas(canvas: HTMLCanvasElement, height?: number): Canvas2D | null {
  const r = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const width = Math.round(r.width) || 200;
  const h = height ?? (Math.round(r.height) || 100);
  canvas.width = width * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width, height: h };
}

export interface MiniOptions {
  /** Lines over the candles, each a series indexed like `data` and a colour. */
  lines?: ReadonlyArray<readonly [Series, string]>;
  /** Draws under the candles; gets the bar spacing. */
  under?: (step: number) => void;
}

function gridLines(ctx: CanvasRenderingContext2D, colour: string, { x, y, w, h }: Rect): void {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let k = 1; k < 4; k++) {
    const gy = Math.round(y + (h * k) / 4) + 0.5;
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
  }
  ctx.stroke();
}

interface Plot {
  ctx: CanvasRenderingContext2D;
  from: number;
  count: number;
  /** The x of the bar `i` places after `from`, and the y of a price. */
  x: (i: number) => number;
  y: (p: number) => number;
}

function overlayLines(plot: Plot, lines: ReadonlyArray<readonly [Series, string]>): void {
  const { ctx } = plot;
  for (const [series, colour] of lines) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < plot.count; i++) {
      const py = plot.y(val(series, plot.from + i));
      if (i === 0) ctx.moveTo(plot.x(i), py);
      else ctx.lineTo(plot.x(i), py);
    }
    ctx.stroke();
  }
}

/** `count` candles of `data` from `from`, scaled to fill `rect`, over a light grid. */
export function miniCandles(
  ctx: CanvasRenderingContext2D,
  palette: MiniPalette,
  rect: Rect,
  data: readonly Candle[],
  from: number,
  count: number,
  options: MiniOptions = {},
): void {
  const shown = data.slice(from, from + count);
  const lo = Math.min(...shown.map((d) => d.l));
  const hi = Math.max(...shown.map((d) => d.h));
  const step = rect.w / count;
  const plot: Plot = {
    ctx,
    from,
    count,
    x: (i) => rect.x + (i + 0.5) * step,
    y: (p) => rect.y + rect.h - ((p - lo) / (hi - lo)) * rect.h,
  };
  const bw = Math.max(1, Math.floor(step * 0.6));
  gridLines(ctx, palette.grid, rect);
  options.under?.(step);
  for (const [i, d] of shown.entries()) {
    const colour = d.c >= d.o ? palette.up : palette.down;
    const cx = Math.round(plot.x(i));
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + 0.5, plot.y(d.h));
    ctx.lineTo(cx + 0.5, plot.y(d.l));
    ctx.stroke();
    ctx.fillStyle = colour;
    const top = Math.min(plot.y(d.o), plot.y(d.c));
    ctx.fillRect(cx - (bw >> 1), top, bw, Math.max(1, Math.abs(plot.y(d.o) - plot.y(d.c))));
  }
  overlayLines(plot, options.lines ?? []);
}

/** A seeded random walk leaning up (`direction` 1) or down (-1), as a 1.5 px line. */
export function sparkline(
  canvas: Canvas2D,
  seed: number,
  direction: number,
  colour: string,
  points = 24,
): void {
  const { ctx, width, height } = canvas;
  const random = mulberry32(seed);
  const values: number[] = [];
  let v = 0;
  for (let i = 0; i < points; i++) {
    v += random() - 0.5 + direction * 0.25;
    values.push(v);
  }
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  values.forEach((p, i) => {
    const px = (i / (points - 1)) * (width - 2) + 1;
    const py = height - 2 - ((p - lo) / (hi - lo || 1)) * (height - 4);
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  });
  ctx.stroke();
}
