// Measures a chart frame from the DOM: the overlays' boxes, the plot's geometry, the price scale.
import { at, type Candle } from "../../lib/chart/data.ts";
import type { ChartFeatures } from "../../lib/chart/features.ts";
import { barWidth, fitPrices, overlayAround, type Overlay } from "../../lib/chart/scale.ts";
import { studiesOf, val } from "../../lib/chart/studies.ts";
import type { ResolvedTheme } from "../../lib/theme/resolve.ts";
import { on, type Frame, type Geometry, type PriceScale } from "./frame.ts";
import type { Pen } from "./pen.ts";

/** The `[data-ob]` elements in `container`, as overlays in `host`'s pixels. Hidden ones don't count. */
export function overlaysIn(container: HTMLElement, host: HTMLElement): Overlay[] {
  const hr = host.getBoundingClientRect();
  return (
    [...container.querySelectorAll<HTMLElement>("[data-ob]")]
      // getClientRects is empty only for elements that aren't rendered; offsetParent is also
      // null for fixed ones, which still cover the chart.
      .filter((el) => el.getClientRects().length > 0)
      .map((el) => {
        const r = el.getBoundingClientRect();
        const box = {
          left: r.left - hr.left,
          right: r.right - hr.left,
          top: r.top - hr.top,
          bottom: r.bottom - hr.top,
        };
        return overlayAround(box, el.dataset["ob"] === "bottom" ? "bottom" : "top");
      })
  );
}

export interface View {
  width: number;
  height: number;
  /** The fractional bar index at the right edge, and how many bars fit. */
  right: number;
  count: number;
  /** The last bar shown. */
  end: number;
}

/** The plot's layout. The price axis is as wide as the widest price in the axis font. */
export function geometry(pen: Pen, axisFont: string, view: View, pane: ChartFeatures["pane"]): Geometry {
  const { width, height } = view;
  pen.font(11, 400, axisFont);
  const timeH = 24;
  const axisW = Math.max(64, Math.ceil(pen.width("00,000.0")) + 24);
  const plotW = width - axisW;
  const paneH = pane === undefined || pane === "none" ? 0 : Math.min(130, Math.max(80, height * 0.2));
  const step = plotW / view.count;
  const first = view.right - view.count;
  return {
    width,
    height,
    timeH,
    axisW,
    plotW,
    paneH,
    priceH: height - timeH - paneH,
    step,
    first,
    x: (i) => (i - first + 0.5) * step,
    i0: Math.max(0, Math.floor(first) - 1),
    i1: Math.min(view.end, Math.ceil(view.right)),
  };
}

interface ScaleInput {
  data: readonly Candle[];
  cfg: ChartFeatures;
  g: Geometry;
  overlays: Overlay[];
  /** Space kept free above the highest bar, and below the lowest. */
  topMin: number;
  bottomMin: number;
  prices: { lo: number; hi: number } | undefined;
}

/** The price scale for the visible bars (and bands and orders), clear of the overlays. */
function priceScale({ data, cfg, g, overlays, topMin, bottomMin, prices }: ScaleInput): PriceScale {
  const study = studiesOf(data);
  const volH = on(cfg.volume) ? g.priceH * 0.12 : 0;
  let lo = Infinity;
  let hi = -Infinity;
  let maxV = 1;
  const bars = [];
  for (let i = g.i0; i <= g.i1; i++) {
    const c = at(data, i);
    const band = on(cfg.bb) && !Number.isNaN(val(study.bollinger.upper, i));
    lo = Math.min(lo, c.l, band ? val(study.bollinger.lower, i) : c.l);
    hi = Math.max(hi, c.h, band ? val(study.bollinger.upper, i) : c.h);
    maxV = Math.max(maxV, c.v);
    bars.push({ x: g.x(i), h: c.h, l: c.l });
  }
  for (const v of cfg.orders === undefined ? [] : Object.values(cfg.orders)) {
    lo = Math.min(lo, v - 200);
    hi = Math.max(hi, v + 200);
  }
  if (prices !== undefined) ({ lo, hi } = prices);
  if (hi <= lo) hi = lo + 1;
  const bottom = g.priceH - volH - bottomMin;
  const { k, base } = fitPrices({ lo, hi, top: topMin, bottom, overlays, bars, spacing: g.step });
  return { lo, hi, volH, maxV, y: (p) => base - (p - lo) * k, p: (y) => lo + (base - y) / k };
}

export interface FrameInput {
  ctx: CanvasRenderingContext2D;
  pen: Pen;
  T: ResolvedTheme;
  options: {
    data: readonly Candle[];
    features: ChartFeatures;
    topMin?: number;
    bottomMin?: number;
    prices?: { lo: number; hi: number };
    frameTop?: number;
  };
  view: View;
  overlays: Overlay[];
}

export function buildFrame({ ctx, pen, T, options, view, overlays }: FrameInput): Frame {
  const { data, features: cfg } = options;
  const g = geometry(pen, T["font-axis"], view, cfg.pane);
  const ps = priceScale({
    data,
    cfg,
    g,
    overlays,
    topMin: options.topMin ?? 16,
    bottomMin: options.bottomMin ?? 14,
    prices: options.prices,
  });
  const bw = barWidth(g.step, Number(T["candle-width"]));
  const study = studiesOf(data);
  return {
    ctx,
    pen,
    T,
    data,
    study,
    cfg,
    g,
    ps,
    bw,
    overlays,
    end: view.end,
    frameTop: options.frameTop ?? 0,
  };
}
