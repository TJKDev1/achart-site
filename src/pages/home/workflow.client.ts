import { fitCanvas, miniCandles, sparkline } from "../../browser/mini.ts";
import { $, onButton, type Home } from "./context.ts";
import { candles } from "../../lib/home.ts";

export function initWorkflow(home: Home): void {
  const section = $("[data-section=workflow]");

  // Plain switches anywhere on the page just flip; named ones belong to a section's script.
  onButton(document, '[data-switch=""]', (b) => {
    b.setAttribute("aria-checked", String(b.getAttribute("aria-checked") !== "true"));
  });

  const draw = () => {
    const t = home.theme();
    for (const canvas of section.querySelectorAll<HTMLCanvasElement>("[data-spark]")) {
      const c = fitCanvas(canvas, 22);
      const direction = Number(canvas.dataset.dir);
      if (c) sparkline(c, Number(canvas.dataset.spark) + 7, direction, direction >= 0 ? t.up : t.down);
    }
    for (const canvas of section.querySelectorAll<HTMLCanvasElement>("[data-win]")) {
      const c = fitCanvas(canvas);
      if (!c) continue;
      c.ctx.fillStyle = t.bg;
      c.ctx.fillRect(0, 0, c.width, c.height);
      const rect = { x: 6, y: 8, w: c.width - 12, h: c.height - 16 };
      miniCandles(c.ctx, t, rect, candles, Number(canvas.dataset.win), Math.max(16, Math.round(c.width / 7)));
    }
  };
  home.onRestyle(draw);
  addEventListener("resize", draw);
}
