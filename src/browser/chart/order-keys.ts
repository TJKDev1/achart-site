// Order lines the keyboard can reach: one transparent vertical slider over each line (the WAI-ARIA
// slider pattern), which Up and Down move a tick at a time, ten with Shift or Page Up and Down.
// Each is named for its side and has the price as its value, so a screen reader reads out the new
// price itself and no live region is needed. The pointer still drags the lines on the canvas.
import type { OrderKey, Orders } from "../../lib/chart/features.ts";
import { keyTicks, orderFocusOrder, orderName, orderValueText, stepPrice } from "../../lib/chart/orders.ts";
import type { PriceScale } from "./frame.ts";

export class OrderKeys {
  readonly #orders: Orders;
  readonly #moved: () => void;
  readonly #handles = new Map<OrderKey, HTMLElement>();

  constructor(host: HTMLElement, orders: Orders, moved: () => void) {
    this.#orders = orders;
    this.#moved = moved;
    for (const key of orderFocusOrder) {
      const handle = document.createElement("span");
      handle.className = "order-key";
      handle.tabIndex = 0;
      handle.setAttribute("role", "slider");
      handle.setAttribute("aria-orientation", "vertical");
      handle.setAttribute("aria-label", orderName(key));
      handle.addEventListener("keydown", (e) => {
        this.#key(key, e);
      });
      this.#handles.set(key, handle);
      host.append(handle);
    }
    this.#value();
  }

  /** Puts each handle over its line and gives it the visible price range; call after every paint. */
  place(scale: PriceScale, width: number): void {
    for (const [key, handle] of this.#handles) {
      handle.style.top = `${Math.round(scale.y(this.#orders[key])) - 8}px`;
      handle.style.width = `${width}px`;
      handle.setAttribute("aria-valuemin", String(stepPrice(scale.lo, 0)));
      handle.setAttribute("aria-valuemax", String(stepPrice(scale.hi, 0)));
    }
  }

  /** Moves an order to the tick nearest `price`, as a drag does. */
  drag(key: OrderKey, price: number): void {
    this.#orders[key] = stepPrice(price, 0);
    this.#value();
  }

  remove(): void {
    for (const handle of this.#handles.values()) handle.remove();
  }

  #key(key: OrderKey, e: KeyboardEvent): void {
    const ticks = keyTicks(e.key, e.shiftKey);
    if (ticks === 0) return;
    e.preventDefault();
    this.#orders[key] = stepPrice(this.#orders[key], ticks);
    this.#value();
    this.#moved();
  }

  #value(): void {
    for (const [key, handle] of this.#handles) {
      handle.setAttribute("aria-valuenow", String(this.#orders[key]));
      handle.setAttribute("aria-valuetext", orderValueText(this.#orders[key]));
    }
  }
}
