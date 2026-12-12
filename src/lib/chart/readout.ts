// The corner readout's values: the last price, the change over a day of bars, and the
// open/high/low/close of the bar under the crosshair. The build prerenders them with
// <Readout> (src/components/Readout.tsx); the chart keeps them current (src/browser/readout.ts).
import { at, type Candle } from "./data.ts";
import { formatPercent, formatPrice } from "./format.ts";

export interface ReadoutValues {
  last: string;
  change: string;
  changeUp: boolean;
  ohlc: { o: string; h: string; l: string; c: string; v: string; up: boolean };
}

/** Values with `end` as the last bar and `hover` the bar under the crosshair. */
export function readoutValues(
  data: readonly Candle[],
  hover = data.length - 1,
  end = data.length - 1,
): ReadoutValues {
  const last = at(data, end);
  const dayAgo = at(data, Math.max(0, end - 24));
  const change = ((last.c - dayAgo.c) / dayAgo.c) * 100;
  const bar = at(data, hover);
  return {
    last: formatPrice(last.c),
    change: formatPercent(change),
    changeUp: change >= 0,
    ohlc: {
      o: formatPrice(bar.o),
      h: formatPrice(bar.h),
      l: formatPrice(bar.l),
      c: formatPrice(bar.c),
      v: String(bar.v),
      up: bar.c >= bar.o,
    },
  };
}
