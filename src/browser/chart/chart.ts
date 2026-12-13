// A canvas candlestick chart in the app's look: grid, candles, volume, indicators, sample
// drawings, a lower pane, draggable orders, a crosshair, and a price axis with tags. It fills its
// host element and redraws when the host resizes.
//
// Elements marked `data-ob="top"` or `data-ob="bottom"` in the container (the host's parent by
// default) are overlays the bars keep clear of: the price scale shrinks until no bar runs under
// them. A `.readout` in the container (see <Readout>) follows the crosshair.
import type { Candle } from "../../lib/chart/data.ts";
import type { ChartFeatures, OrderKey, Orders } from "../../lib/chart/features.ts";
import type { ResolvedTheme } from "../../lib/theme/resolve.ts";
import { readBar } from "../readout.ts";
import { axes, crosshair, frameLines, lowerPane } from "./axes.ts";
import { priceArea } from "./drawings.ts";
import { orderKeys, type Frame, type PriceScale } from "./frame.ts";
import { buildFrame, geometry, overlaysIn, type View } from "./measure.ts";
import { OrderKeys } from "./order-keys.ts";
import { Pen } from "./pen.ts";

export interface ChartOptions {
  data: readonly Candle[];
  /** Read on every draw, so the caller can change it in place. */
  features: ChartFeatures;
  theme: ResolvedTheme;
  /** Target bar spacing in CSS pixels; sets how many bars fit. */
  barPx?: number;
  /** Space kept free above the highest bar. */
  topMin?: number;
  /** The share of the price pane volume bars take, when shown. Defaults to 0.12. */
  volumeShare?: number;
  /** Show this price range instead of fitting the bars shown, so bars appearing don't rescale it. */
  prices?: { lo: number; hi: number };
  /** Empty bars right of the last one. */
  rightPad?: number;
  /** Where the price axis's edge starts, below a header that overlaps the chart. */
  frameTop?: number;
  /** Holds the overlays and the readout. Defaults to the host's parent. */
  container?: HTMLElement;
  /** Called while an order is dragged, after `features.orders` changes. */
  onOrders?: (orders: Orders) => void;
}

export interface Chart {
  setTheme(theme: ResolvedTheme): void;
  /** Re-measure the host and redraw. */
  layout(): void;
  /** Redraw on the next frame. */
  draw(): void;
  /** Scroll back so the last bar shown is at the right edge. */
  follow(): void;
  destroy(): void;
}

export function createChart(host: HTMLElement, options: ChartOptions): Chart {
  return new CanvasChart(host, options);
}

class CanvasChart implements Chart {
  readonly #host: HTMLElement;
  readonly #options: ChartOptions;
  readonly #container: HTMLElement;
  readonly #canvas = document.createElement("canvas");
  readonly #ctx: CanvasRenderingContext2D;
  readonly #pen: Pen;
  readonly #observer: ResizeObserver;
  readonly #abort = new AbortController();
  #theme: ResolvedTheme;
  #size = { width: 0, height: 0, dpr: 1 };
  #raf = 0;
  #viewport = { right: 0, count: 100 };
  #pointer = { x: 0, y: 0, inside: false };
  #drag: { x: number; right: number } | null = null;
  #orderDrag: OrderKey | null = null;
  #lastScale: PriceScale | null = null;
  #orderKeys: OrderKeys | null = null;

  constructor(host: HTMLElement, options: ChartOptions) {
    this.#host = host;
    this.#options = options;
    this.#theme = options.theme;
    this.#container = options.container ?? host.parentElement ?? host;
    const ctx = this.#canvas.getContext("2d");
    if (ctx === null) throw new Error("no 2D canvas");
    host.append(this.#canvas);
    this.#ctx = ctx;
    this.#pen = new Pen(ctx);
    this.#viewport.right = this.#end() + this.#pad();
    this.#listen();
    const { orders } = options.features;
    if (orders !== undefined) {
      this.#orderKeys = new OrderKeys(host, orders, () => {
        options.onOrders?.(orders);
        this.draw();
      });
    }
    this.#observer = new ResizeObserver(() => {
      this.layout();
    });
    this.#observer.observe(host);
  }

  setTheme(theme: ResolvedTheme): void {
    this.#theme = theme;
    this.layout();
  }

  layout(): void {
    const r = this.#host.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.#size = { width: Math.round(r.width), height: Math.round(r.height), dpr };
    this.#canvas.width = this.#size.width * dpr;
    this.#canvas.height = this.#size.height * dpr;
    this.#canvas.style.width = `${this.#size.width}px`;
    this.#canvas.style.height = `${this.#size.height}px`;
    const n = this.#options.data.length;
    this.#viewport.count = Math.max(
      30,
      Math.min(n, Math.round((this.#size.width - 70) / (this.#options.barPx ?? 12))),
    );
    this.draw();
  }

  draw(): void {
    if (this.#raf === 0) {
      this.#raf = requestAnimationFrame(() => {
        this.#raf = 0;
        this.#paint();
      });
    }
  }

  follow(): void {
    this.#viewport.right = this.#end() + this.#pad();
    this.draw();
  }

  destroy(): void {
    this.#observer.disconnect();
    this.#abort.abort();
    cancelAnimationFrame(this.#raf);
    this.#canvas.remove();
    this.#orderKeys?.remove();
  }

  #pad(): number {
    return this.#options.rightPad ?? 8;
  }

  #end(): number {
    const last = this.#options.data.length - 1;
    return Math.min(last, this.#options.features.cut ?? last);
  }

  #view(): View {
    return { ...this.#size, ...this.#viewport, end: this.#end() };
  }

  #frame(): Frame {
    const f = buildFrame({
      ctx: this.#ctx,
      pen: this.#pen,
      T: this.#theme,
      options: this.#options,
      view: this.#view(),
      overlays: overlaysIn(this.#container, this.#host),
    });
    this.#lastScale = f.ps;
    return f;
  }

  #paint(): void {
    if (this.#size.width === 0 || this.#size.height === 0) return;
    const ctx = this.#ctx;
    ctx.setTransform(this.#size.dpr, 0, 0, this.#size.dpr, 0, 0);
    ctx.fillStyle = this.#theme.bg;
    ctx.fillRect(0, 0, this.#size.width, this.#size.height);
    const f = this.#frame();
    const { ticks, lastY } = priceArea(f);
    const pane = lowerPane(f);
    frameLines(f);
    axes(f, ticks, pane, lastY);
    this.#orderKeys?.place(f.ps, f.g.plotW);
    const { x, y, inside } = this.#pointer;
    const over = inside && x < f.g.plotW;
    const bar = over ? Math.max(f.g.i0, Math.min(f.g.i1, Math.round(x / f.g.step + f.g.first - 0.5))) : f.end;
    if (over && y < f.g.height - f.g.timeH && this.#orderDrag === null) crosshair(f, { x, y }, bar, pane);
    const readout = this.#container.querySelector(".readout");
    if (readout !== null) readBar(readout, f.data, bar, f.end);
  }

  #nearOrder(y: number): OrderKey | null {
    const { orders: placed } = this.#options.features;
    const scale = this.#lastScale;
    if (placed === undefined || scale === null) return null;
    let best: OrderKey | null = null;
    let distance = 7;
    for (const key of orderKeys) {
      const d = Math.abs(scale.y(placed[key]) - y);
      if (d < distance) {
        distance = d;
        best = key;
      }
    }
    return best;
  }

  #listen(): void {
    const host = this.#host;
    const signal = this.#abort.signal;
    host.addEventListener(
      "pointermove",
      (e) => {
        this.#move(e);
      },
      { signal },
    );
    host.addEventListener(
      "pointerleave",
      () => {
        this.#pointer.inside = false;
        this.draw();
      },
      { signal },
    );
    host.addEventListener(
      "pointerdown",
      (e) => {
        this.#down(e);
      },
      { signal },
    );
    host.addEventListener(
      "pointerup",
      () => {
        this.#drag = null;
        this.#orderDrag = null;
        host.classList.remove("grab");
        this.draw();
      },
      { signal },
    );
    host.addEventListener(
      "dblclick",
      () => {
        this.follow();
      },
      { signal },
    );
  }

  #move(e: PointerEvent): void {
    const r = this.#host.getBoundingClientRect();
    this.#pointer = { x: e.clientX - r.left, y: e.clientY - r.top, inside: true };
    const { orders: placed } = this.#options.features;
    if (this.#orderDrag !== null && placed !== undefined && this.#lastScale !== null) {
      this.#orderKeys?.drag(this.#orderDrag, this.#lastScale.p(this.#pointer.y));
      this.#options.onOrders?.(placed);
    } else if (this.#drag !== null) {
      const { count } = this.#viewport;
      const right =
        this.#drag.right -
        (this.#pointer.x - this.#drag.x) /
          geometry(this.#pen, this.#theme["font-axis"], this.#view(), this.#options.features.pane).step;
      this.#viewport.right = Math.max(count * 0.4, Math.min(this.#end() + count * 0.5, right));
    }
    this.#host.classList.toggle("ns", (this.#orderDrag ?? this.#nearOrder(this.#pointer.y)) !== null);
    this.draw();
  }

  #down(e: PointerEvent): void {
    const r = this.#host.getBoundingClientRect();
    const key = this.#nearOrder(e.clientY - r.top);
    if (key !== null) {
      this.#orderDrag = key;
      this.#host.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    if (e.pointerType !== "mouse") return;
    this.#drag = { x: e.clientX - r.left, right: this.#viewport.right };
    this.#host.classList.add("grab");
    this.#host.setPointerCapture(e.pointerId);
  }
}
