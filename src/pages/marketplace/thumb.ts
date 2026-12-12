// The marketplace cards' small charts: a theme card in the theme's own colours, any other card
// with what the item draws over the sample candles. No axes, no interaction.
import { miniCandles, type Canvas2D, type Rect } from "../../browser/mini.ts";
import { at } from "../../lib/chart/data.ts";
import { studiesOf, val, type Series } from "../../lib/chart/studies.ts";
import { candles, initialOrders } from "../../lib/home.ts";
import type { Draws } from "../../lib/marketplace/types.ts";
import type { ResolvedTheme } from "../../lib/theme/resolve.ts";

const from = 30;
const count = 110;

/** The price-to-y scale miniCandles uses for the same bars and rectangle. */
function priceY(rect: Rect): (price: number) => number {
  const shown = candles.slice(from, from + count);
  const lo = Math.min(...shown.map((d) => d.l));
  const hi = Math.max(...shown.map((d) => d.h));
  return (p) => rect.y + rect.h - ((p - lo) / (hi - lo)) * rect.h;
}

function line(
  ctx: CanvasRenderingContext2D,
  colour: string,
  points: ReadonlyArray<readonly [number, number]>,
): void {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  for (const [i, [x, y]] of points.entries()) {
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function lowerPane(c: Canvas2D, t: ResolvedTheme, rect: Rect, pane: "rsi" | "macd" | "adx"): void {
  const s = studiesOf(candles);
  const series: Array<readonly [Series, string]> =
    pane === "rsi"
      ? [[s.rsi, t["series-1"]]]
      : pane === "macd"
        ? [
            [s.macd.line, t["series-1"]],
            [s.macd.signal, t["series-2"]],
          ]
        : [[s.adx.adx, t["series-1"]]];
  const values = series.flatMap(([v]) => v.slice(from, from + count)).filter((v) => !Number.isNaN(v));
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const step = rect.w / count;
  c.ctx.fillStyle = t.grid;
  c.ctx.fillRect(rect.x, rect.y - 6, rect.w, 1);
  for (const [study, colour] of series) {
    const points: Array<[number, number]> = [];
    for (let i = 0; i < count; i++) {
      const v = val(study, from + i);
      if (!Number.isNaN(v))
        points.push([rect.x + (i + 0.5) * step, rect.y + rect.h - ((v - lo) / (hi - lo)) * rect.h]);
    }
    line(c.ctx, colour, points);
  }
}

function levels(
  c: Canvas2D,
  rect: Rect,
  y: (p: number) => number,
  prices: ReadonlyArray<readonly [number, string]>,
): void {
  c.ctx.setLineDash([4, 3]);
  for (const [price, colour] of prices) {
    const py = Math.round(y(price)) + 0.5;
    line(c.ctx, colour, [
      [rect.x, py],
      [rect.x + rect.w, py],
    ]);
  }
  c.ctx.setLineDash([]);
}

function profile(c: Canvas2D, t: ResolvedTheme, rect: Rect, y: (p: number) => number): void {
  const bins = new Map<number, number>();
  const size = 180;
  for (const d of candles.slice(from, from + count)) {
    const bin = Math.round(d.c / size);
    bins.set(bin, (bins.get(bin) ?? 0) + d.v);
  }
  const most = Math.max(...bins.values());
  c.ctx.fillStyle = t["volume-up"];
  for (const [bin, volume] of bins) {
    const w = (volume / most) * rect.w * 0.28;
    c.ctx.fillRect(rect.x + rect.w - w, y(bin * size) - 2, w, 4);
  }
}

function studyLines(t: ResolvedTheme, draws: Draws): Array<readonly [Series, string]> {
  const s = studiesOf(candles);
  const lines: Array<readonly [Series, string]> = [];
  if (draws.ma === true) lines.push([s.ema50, t["series-2"]], [s.ema20, t["series-1"]]);
  if (draws.emaCross === true) lines.push([s.ema21, t["series-2"]], [s.ema9, t["series-1"]]);
  if (draws.bb === true) {
    lines.push(
      [s.bollinger.upper, t["series-1"]],
      [s.bollinger.mid, t["series-2"]],
      [s.bollinger.lower, t["series-1"]],
    );
  }
  if (draws.ichimoku === true) {
    lines.push([s.ichimoku.spanA, t.up], [s.ichimoku.spanB, t.down], [s.ichimoku.base, t["series-2"]]);
  }
  if (draws.avwap === true) lines.push([s.avwap, t["series-1"]]);
  return lines;
}

/** The sample drawings and orders, over the candles. */
function drawings(c: Canvas2D, t: ResolvedTheme, rect: Rect, draws: Draws): void {
  const s = studiesOf(candles);
  const y = priceY(rect);
  const x = (bar: number) => rect.x + (bar - from + 0.5) * (rect.w / count);
  if (draws.fib === true) {
    const hi = at(candles, s.fib.hi).h;
    const lo = at(candles, s.fib.lo).l;
    levels(
      c,
      rect,
      y,
      [0, 0.382, 0.618, 1].map((k) => [hi - (hi - lo) * k, t.drawing] as const),
    );
  }
  if (draws.trend === true) {
    line(c.ctx, t.drawing, [
      [x(s.trend.a), y(s.trend.pa)],
      [x(s.trend.b), y(s.trend.pb)],
    ]);
  }
  if (draws.orders === true) {
    const o = initialOrders();
    levels(c, rect, y, [
      [o.tp2, t.up],
      [o.tp1, t.up],
      [o.entry, t["series-1"]],
      [o.sl, t.down],
    ]);
  }
}

/** Draws `draws` over the sample candles in `t`. */
export function drawThumb(c: Canvas2D, t: ResolvedTheme, draws: Draws): void {
  const s = studiesOf(candles);
  const pane = draws.pane === "none" ? undefined : draws.pane;
  const full: Rect = { x: 12, y: 14, w: c.width - 24, h: c.height - 28 };
  const rect = pane === undefined ? full : { ...full, h: full.h * 0.62 };
  const y = priceY(rect);
  const x = (bar: number) => rect.x + (bar - from + 0.5) * (rect.w / count);
  c.ctx.fillStyle = t.bg;
  c.ctx.fillRect(0, 0, c.width, c.height);
  miniCandles(c.ctx, t, rect, candles, from, count, {
    lines: studyLines(t, draws),
    under: () => {
      if (draws.volumeProfile === true) profile(c, t, rect, y);
      if (draws.zone === true) {
        c.ctx.fillStyle = t.selection;
        c.ctx.fillRect(x(s.zone.a), y(s.zone.hi), x(s.zone.b) - x(s.zone.a), y(s.zone.lo) - y(s.zone.hi));
      }
    },
  });
  drawings(c, t, rect, draws);
  if (pane !== undefined)
    lowerPane(c, t, { ...full, y: rect.y + rect.h + 14, h: full.h - rect.h - 14 }, pane);
}
