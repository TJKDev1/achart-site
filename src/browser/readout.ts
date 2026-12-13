import type { Candle } from "../lib/chart/data.ts";
import { readoutValues, type ReadoutValues } from "../lib/chart/readout.ts";

/** Updates a readout rendered by <Readout>. Parts it doesn't have are skipped. */
function writeReadout(readout: Element, values: ReadoutValues): void {
  const last = readout.querySelector("[data-last]");
  if (last) last.textContent = values.last;
  const change = readout.querySelector("[data-chg]");
  if (change) {
    change.textContent = values.change;
    change.className = `r-chg ${values.changeUp ? "up" : "down"}`;
  }
  for (const key of ["o", "h", "l", "c"] as const) {
    const cell = readout.querySelector(`[data-ohlc-${key}]`);
    if (!cell) continue;
    cell.textContent = values.ohlc[key];
    cell.className = values.ohlc.up ? "up" : "down";
  }
  const volume = readout.querySelector("[data-ohlc-v]");
  if (volume) volume.textContent = values.ohlc.v;
}

/** Shows bar `bar` of `data` in a readout, with the change measured to bar `end`. */
export function readBar(readout: Element, data: readonly Candle[], bar: number, end: number): void {
  writeReadout(readout, readoutValues(data, bar, end));
}
