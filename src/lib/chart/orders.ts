// Moving the sample orders on a chart, by dragging or from the keyboard (src/browser/chart).
import type { OrderKey } from "./features.ts";
import { formatPrice } from "./format.ts";

/** Orders sit on multiples of this price step. */
export const orderTick = 5;

/** `price` snapped to the tick grid, then moved `ticks` ticks (negative is down). */
export function stepPrice(price: number, ticks: number, tick = orderTick): number {
  return Math.round(price / tick) * tick + ticks * tick;
}

/**
 * How many ticks a key press moves an order, as a vertical slider takes them: Up and Down one, ten
 * with Shift, Page Up and Page Down ten, other keys none.
 */
export function keyTicks(key: string, shift: boolean): number {
  if (key === "PageUp") return 10;
  if (key === "PageDown") return -10;
  const direction = key === "ArrowUp" ? 1 : key === "ArrowDown" ? -1 : 0;
  return shift ? direction * 10 : direction;
}

/** The order lines in the keyboard's order: the entry, then its exits. */
export const orderFocusOrder: readonly OrderKey[] = ["entry", "sl", "tp1", "tp2"];

const names: Record<OrderKey, string> = {
  entry: "Buy limit",
  sl: "Stop, sell",
  tp1: "Take profit 1, sell",
  tp2: "Take profit 2, sell",
};

/** An order line's name for screen readers: its side. The price is the slider's value. */
export const orderName = (key: OrderKey): string => names[key];

/** An order's price as a screen reader hears it. */
export const orderValueText = (price: number): string => formatPrice(price);
