// Order lines the keyboard can reach: one transparent button over each line, which Up and Down
// move a tick at a time (ten with Shift). Each says its side and price, and a polite live region
// reads out the new price. The pointer still drags the lines on the canvas underneath.
import type { OrderKey, Orders } from "../../lib/chart/features.ts";
import { keyTicks, orderFocusOrder, orderName, stepPrice } from "../../lib/chart/orders.ts";
import type { PriceScale } from "./frame.ts";

export class OrderKeys {
  readonly #orders: Orders;
  readonly #moved: () => void;
  readonly #buttons = new Map<OrderKey, HTMLButtonElement>();
  readonly #live = document.createElement("span");

  constructor(host: HTMLElement, orders: Orders, moved: () => void) {
    this.#orders = orders;
    this.#moved = moved;
    this.#live.className = "sr";
    this.#live.setAttribute("aria-live", "polite");
    for (const key of orderFocusOrder) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "order-key";
      button.setAttribute("aria-keyshortcuts", "ArrowUp ArrowDown Shift+ArrowUp Shift+ArrowDown");
      button.addEventListener("keydown", (e) => {
        this.#key(key, e);
      });
      this.#buttons.set(key, button);
      host.append(button);
    }
    host.append(this.#live);
    this.#name();
  }

  /** Puts each button over its line; call after every paint. */
  place(scale: PriceScale, width: number): void {
    for (const [key, button] of this.#buttons) {
      button.style.top = `${Math.round(scale.y(this.#orders[key])) - 8}px`;
      button.style.width = `${width}px`;
    }
  }

  /** Moves an order to the tick nearest `price`, as a drag does. */
  drag(key: OrderKey, price: number): void {
    this.#orders[key] = stepPrice(price, 0);
    this.#name();
  }

  remove(): void {
    for (const button of this.#buttons.values()) button.remove();
    this.#live.remove();
  }

  #key(key: OrderKey, e: KeyboardEvent): void {
    const ticks = keyTicks(e.key, e.shiftKey);
    if (ticks === 0) return;
    e.preventDefault();
    this.#orders[key] = stepPrice(this.#orders[key], ticks);
    this.#name();
    this.#live.textContent = orderName(key, this.#orders[key]);
    this.#moved();
  }

  #name(): void {
    for (const [key, button] of this.#buttons)
      button.setAttribute("aria-label", orderName(key, this.#orders[key]));
  }
}
