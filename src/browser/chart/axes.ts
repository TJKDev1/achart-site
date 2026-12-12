// The lower pane, the frame, the axes and the crosshair.
import { at } from "../../lib/chart/data.ts";
import { axisTimeLabel, dateTimeLabel, formatPrice } from "../../lib/chart/format.ts";
import { val, type Series } from "../../lib/chart/studies.ts";
import { orderColour, orderKeys, polyline, snap, tag, type Frame } from "./frame.ts";
import type { Ticks } from "./series.ts";

export interface PaneScale {
  top: number;
  height: number;
  lo: number;
  hi: number;
  levels: number[];
  y: (v: number) => number;
}

function paneRange(f: Frame): { lo: number; hi: number; levels: number[]; label: string } {
  const m = f.study.macd;
  if (f.cfg.pane === "adx") return { lo: 0, hi: 100, levels: [20], label: "ADX 14" };
  if (f.cfg.pane !== "macd") return { lo: 0, hi: 100, levels: [30, 70], label: "RSI 14" };
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = f.g.i0; i <= f.g.i1; i++) {
    const values = [val(m.line, i), val(m.signal, i), val(m.histogram, i)];
    lo = Math.min(lo, ...values);
    hi = Math.max(hi, ...values);
  }
  return { lo, hi, levels: [0], label: "MACD 12 26 9" };
}

function paneSeries(f: Frame, pane: PaneScale): void {
  const { ctx, study, T, g } = f;
  const draw = (series: Series, colour: string) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1.5;
    polyline(f, series, pane.y, false);
  };
  if (f.cfg.pane === "rsi") draw(study.rsi, T["series-3"]);
  if (f.cfg.pane === "adx") {
    draw(study.adx.plus, T.up);
    draw(study.adx.minus, T.down);
    draw(study.adx.adx, T["series-3"]);
  }
  if (f.cfg.pane === "macd") {
    for (let i = g.i0; i <= g.i1; i++) {
      const v = val(study.macd.histogram, i);
      ctx.fillStyle = v >= 0 ? T["volume-up"] : T["volume-down"];
      const top = Math.min(pane.y(0), pane.y(v));
      ctx.fillRect(Math.round(g.x(i)) - (f.bw >> 1), top, f.bw, Math.abs(pane.y(v) - pane.y(0)));
    }
    draw(study.macd.line, T["series-1"]);
    draw(study.macd.signal, T["series-2"]);
  }
}

/** The indicator pane under the prices, or null when there is none. */
export function lowerPane(f: Frame): PaneScale | null {
  const { ctx, g, T } = f;
  if (g.paneH === 0) return null;
  const { lo, hi, levels, label } = paneRange(f);
  const top = g.priceH;
  const pane = {
    top,
    height: g.paneH,
    lo,
    hi,
    levels,
    y: (v: number) => top + 10 + ((hi - v) / (hi - lo)) * (g.paneH - 20),
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, top, g.plotW, g.paneH);
  ctx.clip();
  ctx.strokeStyle = T.divider;
  ctx.setLineDash([3, 4]);
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const v of levels) {
    ctx.moveTo(0, snap(pane.y(v)));
    ctx.lineTo(g.plotW, snap(pane.y(v)));
  }
  ctx.stroke();
  ctx.setLineDash([]);
  paneSeries(f, pane);
  ctx.fillStyle = T["text-muted"];
  f.pen.font(12, 400, T["font-ui"]);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(label, 12, top + 14);
  ctx.restore();
  return pane;
}

/** The price axis's edge and the rules above the pane and the time axis. */
export function frameLines(f: Frame): void {
  const { ctx, g, T } = f;
  ctx.strokeStyle = T.divider;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(snap(g.plotW), f.frameTop);
  ctx.lineTo(snap(g.plotW), g.height - g.timeH);
  if (g.paneH > 0) {
    ctx.moveTo(0, snap(g.priceH));
    ctx.lineTo(g.width, snap(g.priceH));
  }
  ctx.moveTo(0, snap(g.height - g.timeH));
  ctx.lineTo(g.width, snap(g.height - g.timeH));
  ctx.stroke();
}

/** Axis labels, skipping prices the last-price or order tags would cover; then those tags. */
export function axes(f: Frame, ticks: Ticks, pane: PaneScale | null, lastY: number): void {
  const { ctx, g, ps, T, pen, cfg } = f;
  ctx.fillStyle = T["axis-text"];
  ctx.textBaseline = "middle";
  pen.font(11, 400, T["font-axis"]);
  const orders = cfg.orders;
  const busy = [lastY, ...(orders === undefined ? [] : orderKeys.map((k) => ps.y(orders[k])))];
  for (const [v, y] of ticks.prices) {
    if (y < f.frameTop + 8 || busy.some((b) => Math.abs(b - y) < 14)) continue;
    pen.text(formatPrice(v), g.plotW + 10, y, "left");
  }
  for (const v of pane?.levels ?? []) pen.text(String(v), g.plotW + 10, pane?.y(v) ?? 0, "left");
  for (const i of ticks.times) {
    const x = g.x(i);
    if (x < 24 || x > g.plotW - 24) continue;
    const t = at(f.data, i).t;
    const midnight = new Date(t).getUTCHours() === 0;
    ctx.fillStyle = midnight ? T.text : T["axis-text"];
    pen.font(11, midnight ? 600 : 400, T["font-axis"]);
    ctx.textAlign = "center";
    ctx.fillText(axisTimeLabel(t), x, g.height - g.timeH / 2 + 0.5);
  }
  const last = at(f.data, f.end);
  const box = (y: number) => ({ x: g.plotW + 3, y, w: g.axisW - 6 });
  tag(f, box(lastY), last.c >= last.o ? T.up : T.down, formatPrice(last.c));
  if (orders !== undefined) {
    for (const key of orderKeys)
      tag(f, box(ps.y(orders[key])), orderColour(T, key), formatPrice(orders[key]));
  }
}

/** Dashed lines through the pointer, with its price (or pane value) and time on the axes. */
export function crosshair(
  f: Frame,
  pointer: { x: number; y: number },
  bar: number,
  pane: PaneScale | null,
): void {
  const { ctx, g, ps, T, pen } = f;
  const x = snap(g.x(bar));
  ctx.strokeStyle = T.crosshair;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.lineTo(x, g.height - g.timeH);
  ctx.moveTo(0, snap(pointer.y));
  ctx.lineTo(g.plotW, snap(pointer.y));
  ctx.stroke();
  ctx.setLineDash([]);
  const value =
    pane !== null && pointer.y > pane.top
      ? pane.hi - ((pointer.y - pane.top - 10) / (pane.height - 20)) * (pane.hi - pane.lo)
      : ps.p(pointer.y);
  tag(f, { x: g.plotW + 3, y: pointer.y, w: g.axisW - 6 }, T.crosshair, formatPrice(value));
  const time = dateTimeLabel(at(f.data, bar).t, "  ");
  pen.font(11, 600, T["font-axis"]);
  const w = pen.width(time) + 16;
  tag(
    f,
    { x: Math.max(0, Math.min(g.plotW - w, x - w / 2)), y: g.height - g.timeH / 2, w },
    T.crosshair,
    time,
  );
}
