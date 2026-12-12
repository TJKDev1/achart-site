import { describe, expect, it } from "vitest";
import { keyTicks, orderFocusOrder, orderName, orderTick, orderValueText, stepPrice } from "./orders.ts";

describe("stepPrice", () => {
  it("moves a price by whole ticks", () => {
    expect(orderTick).toBe(5);
    expect(stepPrice(95_000, 1)).toBe(95_005);
    expect(stepPrice(95_000, -1)).toBe(94_995);
    expect(stepPrice(95_000, 10)).toBe(95_050);
    expect(stepPrice(95_000, -10)).toBe(94_950);
  });

  it("snaps to the tick grid first", () => {
    expect(stepPrice(95_002, 0)).toBe(95_000);
    expect(stepPrice(95_003, 0)).toBe(95_005);
    expect(stepPrice(95_003, 1)).toBe(95_010);
  });

  it("takes another tick size", () => {
    expect(stepPrice(100, 3, 0.5)).toBe(101.5);
    expect(stepPrice(100.3, 0, 0.5)).toBe(100.5);
  });
});

describe("keyTicks", () => {
  it("moves one tick for Up and Down, ten with Shift", () => {
    expect(keyTicks("ArrowUp", false)).toBe(1);
    expect(keyTicks("ArrowDown", false)).toBe(-1);
    expect(keyTicks("ArrowUp", true)).toBe(10);
    expect(keyTicks("ArrowDown", true)).toBe(-10);
  });

  it("moves ten ticks for Page Up and Page Down", () => {
    expect(keyTicks("PageUp", false)).toBe(10);
    expect(keyTicks("PageDown", false)).toBe(-10);
    expect(keyTicks("PageUp", true)).toBe(10);
    expect(keyTicks("PageDown", true)).toBe(-10);
  });

  it("ignores other keys", () => {
    expect(keyTicks("ArrowLeft", false)).toBe(0);
    expect(keyTicks("Enter", true)).toBe(0);
  });
});

describe("orderName", () => {
  it("says the side", () => {
    expect(orderName("entry")).toBe("Buy limit");
    expect(orderName("sl")).toBe("Stop, sell");
    expect(orderName("tp1")).toBe("Take profit 1, sell");
    expect(orderName("tp2")).toBe("Take profit 2, sell");
  });

  it("reads the price as the chart shows it", () => {
    expect(orderValueText(95_982)).toBe("95,982.0");
  });

  it("go entry first, then the exits", () => {
    expect(orderFocusOrder).toEqual(["entry", "sl", "tp1", "tp2"]);
  });
});
