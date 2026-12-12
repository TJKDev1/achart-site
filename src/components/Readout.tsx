// A chart's corner readout: symbol, last price and change, and the bar's OHLC. Put it next to the
// chart's host; the chart keeps it current (src/browser/readout.ts).
import type { ReadoutValues } from "../lib/chart/readout.ts";

function Ohlc({ bar }: { bar: ReadoutValues["ohlc"] }) {
  const cls = bar.up ? "up" : "down";
  return (
    <div class="r-row">
      O
      <b class={cls} data-ohlc-o="">
        {bar.o}
      </b>
      H
      <b class={cls} data-ohlc-h="">
        {bar.h}
      </b>
      L
      <b class={cls} data-ohlc-l="">
        {bar.l}
      </b>
      C
      <b class={cls} data-ohlc-c="">
        {bar.c}
      </b>
      <span>
        Vol <b data-ohlc-v="">{bar.v}</b>
      </span>
    </div>
  );
}

export function Readout({
  name,
  meta,
  values,
  ohlc = true,
}: {
  name: string;
  meta: string;
  values?: ReadoutValues;
  ohlc?: boolean;
}) {
  return (
    <div class="readout" data-ob="top">
      <div class="r-sym">
        <span class="r-name">{name}</span>
        <span class="r-meta">{meta}</span>
      </div>
      {values !== undefined && (
        <div class="r-price">
          <span class="r-last" data-last="">
            {values.last}
          </span>
          <span class={`r-chg ${values.changeUp ? "up" : "down"}`} data-chg="">
            {values.change}
          </span>
        </div>
      )}
      {values !== undefined && ohlc && <Ohlc bar={values.ohlc} />}
    </div>
  );
}
