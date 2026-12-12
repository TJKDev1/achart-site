// One frame of a chart: everything its layers need to draw, measured once per paint.
import type { Candle } from "../../lib/chart/data.ts";
import type { ChartFeatures, OrderKey } from "../../lib/chart/features.ts";
import type { Overlay } from "../../lib/chart/scale.ts";
import { val, type Series, type Studies } from "../../lib/chart/studies.ts";
import type { ResolvedTheme } from "../../lib/theme/resolve.ts";
import type { Align, Pen } from "./pen.ts";

export interface Geometry {
  width: number;
  height: number;
  timeH: number;
  axisW: number;
  plotW: number;
  paneH: number;
  priceH: number;
  /** Bar spacing. */
  step: number;
  /** The fractional bar index at the left edge. */
  first: number;
  /** The first and last bars drawn. */
  i0: number;
  i1: number;
  x: (i: number) => number;
}

export interface PriceScale {
  lo: number;
  hi: number;
  volH: number;
  maxV: number;
  y: (price: number) => number;
  p: (y: number) => number;
}

export interface Frame {
  ctx: CanvasRenderingContext2D;
  pen: Pen;
  T: ResolvedTheme;
  data: readonly Candle[];
  study: Studies;
  cfg: ChartFeatures;
  g: Geometry;
  ps: PriceScale;
  /** Candle body width. */
  bw: number;
  overlays: Overlay[];
  /** The last bar shown. */
  end: number;
  /** Where the price axis's edge starts. */
  frameTop: number;
}

/** Feature flags are optional; absent means off. */
export const on = (flag: boolean | undefined): boolean => flag === true;

/** A coordinate on the pixel grid, so 1 px lines stay crisp. */
export const snap = (v: number): number => Math.round(v) + 0.5;

export const radius = (T: ResolvedTheme, max: number): number =>
  Math.min(Number(T["radius-control"].replace("px", "")), max);

export const orderKeys: readonly OrderKey[] = ["sl", "tp1", "tp2", "entry"];

export function orderColour(T: ResolvedTheme, key: OrderKey): string {
  if (key === "entry") return T.text;
  return key === "sl" ? T.down : T.up;
}

/** A filled, rounded label centred on `y`, as on the price and time axes. */
export function tag(
  f: Frame,
  box: { x: number; y: number; w: number },
  fill: string,
  text: string,
  align: Align = "center",
): void {
  const { ctx, pen, T } = f;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(box.x, box.y - 10, box.w, 20, radius(T, 3));
  ctx.fill();
  ctx.fillStyle = T.bg;
  ctx.textBaseline = "middle";
  pen.font(11, 600, T["font-axis"]);
  pen.text(text, align === "left" ? box.x + 8 : box.x + box.w / 2, box.y + 0.5, align);
}

/**
 * Strokes `series` across the visible bars. A NaN ends the line when `breakOnGap`, and is
 * stepped over otherwise.
 */
export function polyline(f: Frame, series: Series, y: (v: number) => number, breakOnGap: boolean): void {
  const { ctx, g } = f;
  ctx.beginPath();
  let started = false;
  for (let i = g.i0; i <= g.i1; i++) {
    const v = val(series, i);
    if (Number.isNaN(v)) {
      if (breakOnGap) started = false;
      continue;
    }
    if (started) ctx.lineTo(g.x(i), y(v));
    else ctx.moveTo(g.x(i), y(v));
    started = true;
  }
  ctx.stroke();
}

/** A price-area line: `width` px in `colour`, optionally dashed. */
export function line(f: Frame, series: Series, colour: string, width = 1.5, dash: number[] = []): void {
  f.ctx.strokeStyle = colour;
  f.ctx.lineWidth = width;
  f.ctx.setLineDash(dash);
  polyline(f, series, f.ps.y, true);
  f.ctx.setLineDash([]);
}
