// What a chart draws (src/browser/chart.ts reads it on every frame).

export type LowerPane = "none" | "rsi" | "adx" | "macd";
export type OrderKey = "entry" | "sl" | "tp1" | "tp2";
export type Orders = Record<OrderKey, number>;

/** What the chart draws. Change it and call `draw()` (or `layout()` after changing `pane`). */
export interface ChartFeatures {
  volume?: boolean;
  /** EMA 20 and EMA 50. */
  ma?: boolean;
  bb?: boolean;
  ichimoku?: boolean;
  avwap?: boolean;
  /** Volume profile of the visible range, with its point of control. */
  volumeProfile?: boolean;
  trend?: boolean;
  channel?: boolean;
  fib?: boolean;
  zone?: boolean;
  note?: boolean;
  /** The EMA 9/21 cross script: both lines and an Up or Down label at each cross. */
  emaCross?: boolean;
  pane?: LowerPane;
  /** The last bar shown, for replay. Defaults to the last candle. */
  cut?: number;
  /** Buy order with a stop and two take-profits, draggable on the chart. */
  orders?: Orders;
}
