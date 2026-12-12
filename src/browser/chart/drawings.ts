// The price area's marks over the candles: sample drawings, script labels, the last price line
// and the orders.
import { at } from "../../lib/chart/data.ts";
import { formatPrice } from "../../lib/chart/format.ts";
import { on, orderColour, orderKeys, radius, snap, type Frame } from "./frame.ts";
import { candles, grid, indicators, volume, volumeProfile, zone, type Ticks } from "./series.ts";

function segment(f: Frame, from: [number, number], to: [number, number]): void {
  f.ctx.beginPath();
  f.ctx.moveTo(f.g.x(from[0]), f.ps.y(from[1]));
  f.ctx.lineTo(f.g.x(to[0]), f.ps.y(to[1]));
  f.ctx.stroke();
}

/** The trend line through two lows, and the channel parallel to it through the highest high. */
function trendLines(f: Frame): void {
  const { study, cfg, end, data } = f;
  const tl = study.trend;
  if (end < tl.b) return;
  const slope = (tl.pb - tl.pa) / (tl.b - tl.a);
  const trendAt = (i: number) => tl.pa + slope * (i - tl.a);
  f.ctx.strokeStyle = f.T.drawing;
  f.ctx.lineWidth = 1.5;
  const far = end + 30;
  if (on(cfg.trend) || on(cfg.channel)) segment(f, [tl.a, trendAt(tl.a)], [far, trendAt(far)]);
  if (on(cfg.channel)) {
    let offset = 0;
    for (let i = tl.a; i <= tl.b; i++) offset = Math.max(offset, at(data, i).h - trendAt(i));
    segment(f, [tl.a, trendAt(tl.a) + offset], [far, trendAt(far) + offset]);
  }
}

function fibonacci(f: Frame): void {
  const { ctx, g, ps, T, study, data, pen } = f;
  if (f.end < study.fib.lo) return;
  const high = at(data, study.fib.hi).h;
  const low = at(data, study.fib.lo).l;
  const x0 = g.x(study.fib.hi);
  const xe = Math.min(g.plotW * (on(f.cfg.volumeProfile) ? 0.76 : 1), g.x(study.fib.lo + 14));
  if (xe < 80) return;
  pen.font(11, 400, T["font-axis"]);
  for (const r of [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1]) {
    const p = low + (high - low) * r;
    const y = snap(ps.y(p));
    ctx.strokeStyle = T.drawing;
    ctx.lineWidth = 1;
    ctx.globalAlpha = r === 0.618 || r === 0.5 ? 1 : 0.7;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(xe, y);
    ctx.stroke();
    ctx.globalAlpha = 1;
    const text = `${r}  ${formatPrice(p)}`;
    ctx.fillStyle = T.bg;
    ctx.fillRect(xe + 2, y - 8, pen.width(text) + 10, 16);
    ctx.fillStyle = T["text-muted"];
    ctx.textBaseline = "middle";
    pen.text(text, xe + 7, y + 0.5, "left");
  }
}

interface LabelStyle {
  fill: string;
  ink: string;
  /** An outline in this colour, at the current line width. */
  edge?: string;
  /** Width beyond the text's. */
  pad: number;
  radius: number;
}

/** A text label in a rounded box `h` tall, centred on `cx`, its top at `top`. */
function label(f: Frame, text: string, box: { cx: number; top: number; h: number }, style: LabelStyle): void {
  const { ctx } = f;
  const w = ctx.measureText(text).width + style.pad;
  ctx.fillStyle = style.fill;
  ctx.beginPath();
  ctx.roundRect(box.cx - w / 2, box.top, w, box.h, radius(f.T, style.radius));
  ctx.fill();
  if (style.edge !== undefined) {
    ctx.strokeStyle = style.edge;
    ctx.stroke();
  }
  ctx.fillStyle = style.ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, box.cx, box.top + box.h / 2 + 0.5);
}

function note(f: Frame): void {
  const b = f.study.trend.b;
  if (f.end < b) return;
  f.pen.font(12, 600, f.T["font-ui"]);
  f.ctx.lineWidth = 1;
  const box = { cx: f.g.x(b), top: f.ps.y(at(f.data, b).l) + 22, h: 22 };
  label(f, "Retest", box, {
    fill: f.T["surface-raised"],
    ink: f.T.text,
    edge: f.T.drawing,
    pad: 16,
    radius: 4,
  });
}

/** The EMA cross script's labels: Up under the bar, Down over it. */
function crossLabels(f: Frame): void {
  f.pen.font(11, 600, f.T["font-ui"]);
  for (const [i, dir] of f.study.emaCrosses) {
    if (i < f.g.i0 || i > f.g.i1) continue;
    const c = at(f.data, i);
    const y = dir > 0 ? f.ps.y(c.l) + 10 : f.ps.y(c.h) - 30;
    const fill = dir > 0 ? f.T.up : f.T.down;
    label(
      f,
      dir > 0 ? "Up" : "Down",
      { cx: f.g.x(i), top: y, h: 20 },
      { fill, ink: f.T.bg, pad: 12, radius: 3 },
    );
  }
}

/** The dotted last-price line, starting right of any overlay it would run through. */
function lastPrice(f: Frame): number {
  const { ctx, g, ps, T } = f;
  const y = ps.y(at(f.data, f.end).c);
  const start = f.overlays.reduce((a, o) => (y > o.y0 + 6 && y < o.y1 - 6 ? Math.max(a, o.x1) : a), 0);
  ctx.strokeStyle = T["last-price"];
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 3]);
  ctx.beginPath();
  ctx.moveTo(start, snap(y));
  ctx.lineTo(g.plotW, snap(y));
  ctx.stroke();
  ctx.setLineDash([]);
  return y;
}

const orderLabels = { entry: "Buy 0.25", sl: "Stop", tp1: "TP1", tp2: "TP2" } as const;

/** Order lines with a draggable label: the entry solid, the exits dashed. */
function orders(f: Frame): void {
  const { ctx, g, ps, T, cfg } = f;
  if (cfg.orders === undefined) return;
  for (const key of orderKeys) {
    const colour = orderColour(T, key);
    const y = snap(ps.y(cfg.orders[key]));
    ctx.strokeStyle = colour;
    ctx.lineWidth = key === "entry" ? 1.5 : 1;
    ctx.setLineDash(key === "entry" ? [] : [6, 4]);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(g.plotW, y);
    ctx.stroke();
    ctx.setLineDash([]);
    f.pen.font(11, 600, T["font-ui"]);
    const text = orderLabels[key];
    const x = g.plotW * 0.55;
    const cx = x + (ctx.measureText(text).width + 18) / 2;
    label(f, text, { cx, top: y - 10, h: 20 }, { fill: T.bg, ink: colour, edge: colour, pad: 18, radius: 3 });
    // Grip
    ctx.fillStyle = T["text-faint"];
    ctx.beginPath();
    for (const dy of [-3, 0, 3]) ctx.rect(x - 10, y + dy - 0.5, 6, 1);
    ctx.fill();
  }
}

/** The grid, then the price area clipped to itself, back to front. */
export function priceArea(f: Frame): { ticks: Ticks; lastY: number } {
  const { cfg, ctx } = f;
  const ticks = grid(f);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, f.g.plotW, f.g.priceH);
  ctx.clip();
  if (on(cfg.volumeProfile)) volumeProfile(f);
  if (on(cfg.zone)) zone(f);
  if (on(cfg.volume)) volume(f);
  indicators(f);
  candles(f);
  trendLines(f);
  if (on(cfg.fib)) fibonacci(f);
  if (on(cfg.note)) note(f);
  if (on(cfg.emaCross)) crossLabels(f);
  const lastY = lastPrice(f);
  orders(f);
  ctx.restore();
  return { ticks, lastY };
}
