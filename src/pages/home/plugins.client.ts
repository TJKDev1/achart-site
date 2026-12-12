import { fitCanvas, miniCandles, type Canvas2D, type MiniPalette } from "../../browser/mini.ts";
import { studiesOf } from "../../lib/chart/studies.ts";
import { candles, cards, rangeBars } from "../../lib/home.ts";
import type { ResolvedTheme } from "../../lib/theme/resolve.ts";
import { $, type Home } from "./context.ts";

// The Ember theme card shows its own colours, whatever the page's theme.
const ember: MiniPalette = { bg: "#17120F", grid: "#2A221D", up: "#8BD49A", down: "#FF8F6B" };

type Thumbnail = (c: Canvas2D, t: ResolvedTheme) => void;

const inset = ({ width, height }: Canvas2D) => ({ x: 14, y: 16, w: width - 28, h: height - 32 });

function sessionBoxes(c: Canvas2D, t: ResolvedTheme): void {
  miniCandles(c.ctx, t, inset(c), candles, 48, 40, {
    under: (step) => {
      c.ctx.strokeStyle = t["control-border"];
      c.ctx.setLineDash([3, 3]);
      for (const [s, e] of [
        [0, 8],
        [24, 32],
      ] as const) {
        c.ctx.strokeRect(Math.round(14 + s * step) + 0.5, 10.5, Math.round((e - s) * step), c.height - 21);
      }
      c.ctx.setLineDash([]);
    },
  });
}

function rangeBarChart({ ctx, width, height }: Canvas2D, t: ResolvedTheme): void {
  const bars = rangeBars(candles, 160, 30).slice(-36);
  const all = bars.flat();
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const step = (width - 28) / bars.length;
  const y = (v: number) => 16 + (height - 32) - ((v - lo) / (hi - lo)) * (height - 32);
  for (const [i, [o, c]] of bars.entries()) {
    ctx.fillStyle = c > o ? t.up : t.down;
    const w = Math.max(2, Math.floor(step) - 1);
    ctx.fillRect(Math.round(14 + i * step), Math.min(y(o), y(c)), w, Math.abs(y(o) - y(c)) - 1);
  }
}

const thumbnails: Record<(typeof cards)[number]["name"], Thumbnail> = {
  Ember: (c) => {
    miniCandles(c.ctx, ember, inset(c), candles, 60, 40);
  },
  "Trend kit": (c, t) => {
    const { ema20, ema50 } = studiesOf(candles);
    const lines = [
      [ema50, t["series-2"]],
      [ema20, t["series-1"]],
    ] as const;
    miniCandles(c.ctx, t, inset(c), candles, 70, 50, { lines });
  },
  "Session boxes": sessionBoxes,
  "Range bars": rangeBarChart,
};

export function initPlugins(home: Home): void {
  const section = $("[data-section=plugins]");
  const draw = () => {
    const t = home.theme();
    for (const canvas of section.querySelectorAll<HTMLCanvasElement>("[data-card]")) {
      const card = cards[Number(canvas.dataset.card)];
      const c = fitCanvas(canvas, 130);
      if (card === undefined || c === null) continue;
      c.ctx.fillStyle = card.name === "Ember" ? ember.bg : t.bg;
      c.ctx.fillRect(0, 0, c.width, c.height);
      thumbnails[card.name](c, t);
    }
  };
  home.onRestyle(draw);
  addEventListener("resize", draw);
}
