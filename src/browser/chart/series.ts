// The price area's data layers, back to front: grid, volume profile, zone, volume, indicator
// lines, candles.
import { at } from "../../lib/chart/data.ts";
import { hourStep, niceStep } from "../../lib/chart/scale.ts";
import { val } from "../../lib/chart/studies.ts";
import { line, on, snap, type Frame } from "./frame.ts";

export interface Ticks {
  /** Price and y of each horizontal grid line. */
  prices: Array<[number, number]>;
  /** Bar index of each vertical grid line. */
  times: number[];
}

function dashOf(pattern: string): number[] {
  return pattern === "" || pattern === "none" ? [] : pattern.split(/\s+/u).map(Number);
}

export function grid(f: Frame): Ticks {
  const { ctx, g, ps, T, data } = f;
  ctx.lineWidth = 1;
  ctx.strokeStyle = T.grid;
  ctx.setLineDash(dashOf(T["grid-dash"]));
  ctx.beginPath();
  const top = ps.p(0);
  const bottom = ps.p(g.priceH);
  const step = niceStep((top - bottom) / Math.max(3, Math.round(g.priceH / 80)));
  const prices: Array<[number, number]> = [];
  for (let k = Math.ceil(bottom / step); k * step <= top; k++) {
    const y = ps.y(k * step);
    if (y < 8 || y > g.priceH - 8) continue;
    prices.push([k * step, y]);
    ctx.moveTo(0, snap(y));
    ctx.lineTo(g.plotW, snap(y));
  }
  const hours = hourStep(g.step);
  const times: number[] = [];
  const last = Math.min(data.length - 1, Math.ceil(g.first + g.plotW / g.step));
  for (let i = Math.max(0, Math.floor(g.first)); i <= last; i++) {
    if (new Date(at(data, i).t).getUTCHours() % hours === 0) times.push(i);
  }
  for (const i of times) {
    const x = snap(g.x(i));
    if (x > g.plotW) continue;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, g.height - g.timeH);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  // Clear the grid behind the overlays' text.
  ctx.fillStyle = T.bg;
  for (const o of f.overlays) ctx.fillRect(o.x0 + 6, o.y0 + 6, o.x1 - o.x0 - 12, o.y1 - o.y0 - 12);
  return { prices, times };
}

/** Volume by price over the visible bars, from the price axis leftwards, with the point of control. */
export function volumeProfile(f: Frame): void {
  const { ctx, g, ps, T, data } = f;
  const bins = 28;
  const bh = (ps.hi - ps.lo) / bins;
  const ups = Array.from({ length: bins }, () => 0);
  const downs = Array.from({ length: bins }, () => 0);
  for (let i = g.i0; i <= g.i1; i++) {
    const c = at(data, i);
    const b = Math.min(bins - 1, Math.max(0, Math.floor(((c.h + c.l) / 2 - ps.lo) / bh)));
    const side = c.c >= c.o ? ups : downs;
    side[b] = val(side, b) + c.v;
  }
  const totals = ups.map((u, i) => u + val(downs, i));
  const most = Math.max(...totals);
  const maxW = g.plotW * 0.22;
  for (let b = 0; b < bins; b++) {
    const y0 = ps.y(ps.lo + (b + 1) * bh) + 1;
    const hh = Math.max(1, ps.y(ps.lo + b * bh) - y0 - 1);
    const wu = (val(ups, b) / most) * maxW;
    const wd = (val(downs, b) / most) * maxW;
    ctx.fillStyle = T["volume-up"];
    ctx.fillRect(g.plotW - wu, y0, wu, hh);
    ctx.fillStyle = T["volume-down"];
    ctx.fillRect(g.plotW - wu - wd, y0, wd, hh);
  }
  const py = snap(ps.y(ps.lo + (totals.indexOf(most) + 0.5) * bh));
  ctx.strokeStyle = T["text-muted"];
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(g.plotW - maxW - 40, py);
  ctx.lineTo(g.plotW, py);
  ctx.stroke();
  ctx.fillStyle = T["text-muted"];
  f.pen.font(11, 600, T["font-ui"]);
  ctx.textBaseline = "bottom";
  ctx.textAlign = "left";
  ctx.fillText("POC", g.plotW - maxW - 40, py - 3);
}

export function zone(f: Frame): void {
  const { ctx, g, ps, T } = f;
  const z = f.study.zone;
  const x0 = g.x(z.a) - g.step / 2;
  const x1 = g.x(z.b) + g.step / 2;
  ctx.strokeStyle = T.drawing;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x0, ps.y(z.hi), x1 - x0, ps.y(z.lo) - ps.y(z.hi));
  ctx.fillStyle = T.hover;
  ctx.fillRect(x0, ps.y(z.hi), x1 - x0, ps.y(z.lo) - ps.y(z.hi));
}

export function volume(f: Frame): void {
  const { ctx, g, ps, T, data, bw } = f;
  const bottoms = f.overlays.filter((o) => o.pos === "bottom" && g.priceH - ps.volH < o.y1);
  for (let i = g.i0; i <= g.i1; i++) {
    const c = at(data, i);
    const x = Math.round(g.x(i));
    if (bottoms.some((o) => x > o.x0 && x < o.x1)) continue;
    const hh = Math.max(1, (c.v / ps.maxV) * ps.volH);
    ctx.fillStyle = c.c >= c.o ? T["volume-up"] : T["volume-down"];
    ctx.fillRect(x - (bw >> 1), g.priceH - 4 - hh, bw, hh);
  }
}

export function indicators(f: Frame): void {
  const { cfg, study, T, ctx, ps } = f;
  if (on(cfg.ma)) {
    line(f, study.ema50, T["series-2"]);
    line(f, study.ema20, T["series-1"]);
  }
  if (on(cfg.bb)) {
    line(f, study.bollinger.upper, T["series-1"], 1);
    line(f, study.bollinger.mid, T["series-1"], 1, [4, 3]);
    line(f, study.bollinger.lower, T["series-1"], 1);
  }
  if (on(cfg.ichimoku)) {
    line(f, study.ichimoku.conversion, T["series-1"], 1);
    line(f, study.ichimoku.base, T["series-3"], 1);
    line(f, study.ichimoku.spanA, T.up, 1);
    line(f, study.ichimoku.spanB, T.down, 1);
  }
  if (on(cfg.avwap)) {
    line(f, study.avwap, T["series-2"]);
    if (study.anchor >= f.g.i0) {
      const x = f.g.x(study.anchor);
      const y = ps.y(at(f.data, study.anchor).l) + 14;
      ctx.fillStyle = T["series-2"];
      ctx.beginPath();
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x - 5, y + 3);
      ctx.lineTo(x + 5, y + 3);
      ctx.fill();
    }
  }
  if (on(cfg.emaCross)) {
    line(f, study.ema21, T["text-muted"]);
    line(f, study.ema9, T.accent);
  }
}

export function candles(f: Frame): void {
  const { ctx, g, ps, T, data, bw } = f;
  for (let i = g.i0; i <= g.i1; i++) {
    const c = at(data, i);
    const up = c.c >= c.o;
    const x = Math.round(g.x(i));
    const y = Math.min(ps.y(c.o), ps.y(c.c));
    const hh = Math.max(1, Math.abs(ps.y(c.c) - ps.y(c.o)));
    const body = up ? T["candle-up-body"] : T["candle-down-body"];
    const hollow = body === "none";
    ctx.strokeStyle = up ? T["candle-up-wick"] : T["candle-down-wick"];
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 0.5, ps.y(c.h));
    // A hollow body's wick stops at the body.
    if (hollow && bw >= 3) {
      ctx.lineTo(x + 0.5, y);
      ctx.moveTo(x + 0.5, y + hh);
    }
    ctx.lineTo(x + 0.5, ps.y(c.l));
    ctx.stroke();
    if (!hollow) {
      ctx.fillStyle = body;
      ctx.fillRect(x - (bw >> 1), y, bw, hh);
    }
    if (hollow || bw >= 4) {
      ctx.strokeStyle = up ? T["candle-up-border"] : T["candle-down-border"];
      ctx.strokeRect(x - (bw >> 1) + 0.5, y + 0.5, Math.max(0, bw - 1), Math.max(0, hh - 1));
    }
  }
}
