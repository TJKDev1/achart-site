// Moving the sample orders on a chart, by dragging or from the keyboard (src/browser/chart).
import type { OrderKey } from "./features.ts";
import { formatPrice } from "./format.ts";

/** Orders sit on multiples of this price step. */
export const orderTick = 5;

/** `price` snapped to the tick grid, then moved `ticks` ticks (negative is down). */
export function stepPrice(price: number, ticks: number, tick = orderTick): number {
  return Math.round(price / tick) * tick + ticks * tick;
}

/** How many ticks a key press moves an order: Up and Down one, ten with Shift, other keys none. */
export function keyTicks(key: string, shift: boolean): number {
  const direction = key === "ArrowUp" ? 1 : key === "ArrowDown" ? -1 : 0;
  return shift ? direction * 10 : direction;
}

/** The order lines in the keyboard's order: the entry, then its exits. */
export const orderFocusOrder: readonly OrderKey[] = ["entry", "sl", "tp1", "tp2"];

const sides: Record<OrderKey, string> = {
  entry: "Buy limit",
  sl: "Stop, sell",
  tp1: "Take profit 1, sell",
  tp2: "Take profit 2, sell",
};

/** An order line's name for screen readers: its side and its price. */
export function orderName(key: OrderKey, price: number): string {
  return `${sides[key]} at ${formatPrice(price)}`;
}
