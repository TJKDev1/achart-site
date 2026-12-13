import type { Chart } from "../../browser/chart/chart.ts";
import { at } from "../../lib/chart/data.ts";
import type { ChartFeatures, LowerPane } from "../../lib/chart/features.ts";
import { dateTimeLabel } from "../../lib/chart/format.ts";
import { candles, initialTools, isToolKey, lastIndex } from "../../lib/home.ts";
import { $, onButton, press, type Home } from "./context.ts";

const isPane = (v: string | undefined): v is LowerPane =>
  v === "none" || v === "rsi" || v === "adx" || v === "macd";

/** Plays the chart forward a bar at a time from a point back in the series. */
class Replay {
  readonly #tools: ChartFeatures;
  readonly #chart: Chart;
  readonly #sync: () => void;
  #timer = 0;

  constructor(tools: ChartFeatures, chart: Chart, sync: () => void) {
    this.#tools = tools;
    this.#chart = chart;
    this.#sync = sync;
  }

  get playing(): boolean {
    return this.#timer !== 0;
  }

  toggle(): void {
    if (this.playing) {
      this.stop();
      return;
    }
    if ((this.#tools.cut ?? lastIndex) >= lastIndex) this.#tools.cut = 60;
    this.#timer = window.setInterval(() => {
      this.#tools.cut = Math.min(lastIndex, (this.#tools.cut ?? lastIndex) + 1);
      if (this.#tools.cut >= lastIndex) this.stop();
      this.#show();
    }, 140);
    this.#show();
  }

  /** Jumps to `bar` and stops playing. */
  seek(bar: number): void {
    this.#tools.cut = bar;
    this.stop();
  }

  stop(): void {
    clearInterval(this.#timer);
    this.#timer = 0;
    this.#show();
  }

  #show(): void {
    this.#chart.follow();
    this.#sync();
  }
}

export function initCharting(home: Home): void {
  const section = $("[data-section=charting]");
  const tools = initialTools();
  const chart = home.chart("tools", tools, { barPx: 9, topMin: 16, rightPad: 4 });
  const scrub = $("[data-scrub]", section);
  if (!(scrub instanceof HTMLInputElement)) throw new TypeError("the replay slider is not an <input>");
  const play = $("[data-play]", section);

  const sync = () => {
    press("[data-tool]", (b) => isToolKey(b.dataset.tool) && tools[b.dataset.tool] === true, section);
    press("[data-pane]", (b) => b.dataset.pane === tools.pane, section);
    const cut = tools.cut ?? lastIndex;
    const when = cut === lastIndex ? "Live" : dateTimeLabel(at(candles, cut).t);
    scrub.value = String(cut);
    scrub.setAttribute("aria-valuetext", when);
    $("[data-scrub-t]", section).textContent = when;
    // The label says what a press does; a pressed state on top would say it twice.
    play.toggleAttribute("data-playing", replay.playing);
    play.setAttribute("aria-label", replay.playing ? "Pause replay" : "Play replay");
  };
  const replay = new Replay(tools, chart, sync);

  onButton(section, "[data-tool]", (b) => {
    const key = b.dataset.tool;
    if (!isToolKey(key)) return;
    tools[key] = tools[key] !== true;
    sync();
    chart.draw();
  });
  onButton(section, "[data-pane]", (b) => {
    if (!isPane(b.dataset.pane)) return;
    tools.pane = b.dataset.pane;
    sync();
    chart.layout();
  });
  onButton(section, "[data-play]", () => {
    replay.toggle();
  });
  scrub.addEventListener("input", () => {
    replay.seek(Number(scrub.value));
  });
  sync();
}
