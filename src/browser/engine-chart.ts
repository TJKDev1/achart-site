// Browser adapter for the lite web engine (`achart`, ADR 0068) used on the main site's home and
// marketplace item pages wherever `canUseEngine` says the lite engine renders the features cleanly.
import { createChart as createLiteChart, type Chart as LiteChart, type ThemeObject } from "achart";
import type { Candle } from "../lib/chart/data.ts";
import { barIndexAt, candlesToBars, initialRange, seriesToPoints } from "../lib/chart/engine.ts";
import type { ChartFeatures } from "../lib/chart/features.ts";
import { studiesOf } from "../lib/chart/studies.ts";
import type { Mode } from "../lib/theme/ids.ts";
import { readBar } from "./readout.ts";

export interface EngineChartOptions {
  data: readonly Candle[];
  features: ChartFeatures;
  theme: ThemeObject;
  mode: Mode;
  barPx?: number | undefined;
  rightPad?: number | undefined;
  container?: HTMLElement | undefined;
  label?: string | undefined;
}

export interface EngineChart {
  setAppearance(theme: ThemeObject, mode: Mode): void;
  follow(): void;
  destroy(): void;
}

/**
 * Mounts an `achart` lite chart asynchronously into `host` with safe teardown on destroy or WASM
 * faults, live theme/mode updates, double-click range reset and `<Readout>` crosshair syncing.
 */
export function createEngineChart(host: HTMLElement, options: EngineChartOptions): EngineChart {
  return new MountedEngineChart(host, options);
}

class MountedEngineChart implements EngineChart {
  readonly #host: HTMLElement;
  readonly #options: EngineChartOptions;
  #live: LiteChart | null = null;
  #destroyed = false;
  #theme: ThemeObject;
  #mode: Mode;
  #appliedTheme: ThemeObject;
  #appliedMode: Mode;
  #hostLabel: string | null = null;
  #unlisten: Array<() => void> = [];

  constructor(host: HTMLElement, options: EngineChartOptions) {
    this.#host = host;
    this.#options = options;
    this.#theme = options.theme;
    this.#mode = options.mode;
    this.#appliedTheme = options.theme;
    this.#appliedMode = options.mode;
    void this.#mount();
  }

  setAppearance(theme: ThemeObject, mode: Mode): void {
    this.#theme = theme;
    this.#mode = mode;
    this.#syncAppearance();
  }

  follow(): void {
    if (this.#live === null) return;
    try {
      this.#live.setRange(frameRange(this.#host, this.#options));
    } catch {
      this.destroy();
    }
  }

  destroy(): void {
    this.#destroyed = true;
    for (const off of this.#unlisten) off();
    this.#unlisten = [];
    this.#live?.destroy();
    this.#live = null;
    if (this.#hostLabel !== null) {
      this.#host.setAttribute("aria-label", this.#hostLabel);
      this.#hostLabel = null;
    }
  }

  #syncAppearance(): void {
    if (this.#live === null) return;
    try {
      if (this.#theme !== this.#appliedTheme) {
        this.#live.setTheme(this.#theme);
        this.#appliedTheme = this.#theme;
      }
      if (this.#mode !== this.#appliedMode) {
        this.#live.setMode(this.#mode);
        this.#appliedMode = this.#mode;
      }
    } catch {
      this.destroy();
    }
  }

  async #mount(): Promise<void> {
    const startTheme = this.#theme;
    const startMode = this.#mode;
    const hostLabel = this.#host.getAttribute("aria-label");
    const label = this.#options.label ?? hostLabel ?? undefined;
    let chart: LiteChart;
    try {
      chart = await createLiteChart(this.#host, {
        theme: startTheme,
        mode: startMode,
        timeZone: "utc",
        wheel: "focused",
        legend: false,
        ...(label === undefined ? {} : { label }),
      });
    } catch {
      return;
    }
    if (this.#destroyed) {
      chart.destroy();
      return;
    }
    if (hostLabel !== null) {
      this.#hostLabel = hostLabel;
      this.#host.removeAttribute("aria-label");
    }
    this.#live = chart;
    this.#appliedTheme = startTheme;
    this.#appliedMode = startMode;
    this.#wire(chart);
  }

  #wire(chart: LiteChart): void {
    const onError = () => {
      this.destroy();
    };
    const onDoubleClick = () => {
      this.follow();
    };
    try {
      this.#unlisten.push(chart.on("error", onError));
      addEngineSeries(chart, this.#options.data, this.#options.features);
      if (this.#live === null) return;
      const offReadout = wireReadout(chart, this.#host, this.#options);
      if (offReadout !== null) this.#unlisten.push(offReadout);
      this.#host.addEventListener("dblclick", onDoubleClick);
      this.#unlisten.push(() => {
        this.#host.removeEventListener("dblclick", onDoubleClick);
      });
      this.#syncAppearance();
      if (this.#live !== null) chart.setRange(frameRange(this.#host, this.#options));
    } catch {
      this.destroy();
    }
  }
}

function addEngineSeries(chart: LiteChart, data: readonly Candle[], features: ChartFeatures): void {
  const candles = chart.addCandles(candlesToBars(data));
  if (features.volume === true) {
    const volume = chart.addPane({ height: 0.16 });
    chart.addSeries("histogram", candles, {
      column: "volume",
      colors: "by-bar",
      bar_fraction: 0.85,
      pane: volume,
    });
  }
  if (features.ma === true) {
    const fast = chart.addIndicator("ema", candles, { period: 20 });
    const slow = chart.addIndicator("ema", candles, { period: 50 });
    chart.addSeries("line", fast);
    chart.addSeries("line", slow);
  }
  if (features.bb === true) {
    const { upper, mid, lower } = studiesOf(data).bollinger;
    chart.addLine(seriesToPoints(data, upper));
    chart.addLine(seriesToPoints(data, mid));
    chart.addLine(seriesToPoints(data, lower));
  }
}

function wireReadout(chart: LiteChart, host: HTMLElement, options: EngineChartOptions): (() => void) | null {
  const container = options.container ?? host.parentElement ?? host;
  const readout = container.querySelector(".readout");
  if (readout === null || options.data.length === 0) return null;
  const last = options.data.length - 1;
  return chart.on("crosshair", (hit) => {
    const bar = hit === null ? last : barIndexAt(options.data, hit.time);
    readBar(readout, options.data, bar, last);
  });
}

function frameRange(host: HTMLElement, options: EngineChartOptions): { from: number; to: number } | null {
  const width = host.getBoundingClientRect().width;
  return initialRange(options.data, width > 0 ? width : 800, options.barPx ?? 12, options.rightPad ?? 8);
}
