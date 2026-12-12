import { describe, expect, it } from "vitest";
import type { Candle } from "./chart/data.ts";
import type { CodePart } from "./code.ts";
import {
  candles,
  cards,
  drawingChips,
  indicatorChips,
  initialOrders,
  initialTools,
  isTicketField,
  isToolKey,
  lastIndex,
  rangeBars,
  themeFileExcerpt,
  ticketText,
} from "./home.ts";

/** Parts back in the `<k>…</k>` markup `highlight` reads. */
const markup = (parts: readonly CodePart[]) =>
  parts.map(([text, kind]) => (kind ? `<${kind}>${text}</${kind}>` : text)).join("");

describe("sample state", () => {
  it("starts from the last candle", () => {
    expect(lastIndex).toBe(139);
    expect(initialOrders()).toEqual({ entry: 95982, sl: 95282, tp1: 97082, tp2: 97882 });
    expect(initialTools()).toEqual({
      volume: true,
      avwap: true,
      volumeProfile: true,
      fib: true,
      pane: "rsi",
      cut: 139,
    });
    expect(candles).toHaveLength(140);
  });

  it("names the chips", () => {
    expect(indicatorChips).toEqual([
      ["ma", "MA"],
      ["bb", "BB"],
      ["ichimoku", "Ichimoku"],
      ["avwap", "Anchored VWAP"],
      ["volumeProfile", "Volume profile"],
    ]);
    expect(drawingChips).toEqual([
      ["trend", "Trend line"],
      ["channel", "Channel"],
      ["fib", "Fib"],
      ["zone", "Zone"],
      ["note", "Note"],
    ]);
  });

  it("tells tool keys and ticket fields apart", () => {
    expect(["ma", "volumeProfile", "trend", "note"].every((k) => isToolKey(k))).toBe(true);
    expect([undefined, "", "pane", "MA"].some((k) => isToolKey(k))).toBe(false);
    const fields = ["entry", "sl", "tp1", "tp2", "pl-sl", "pl-tp1", "pl-tp2", "rr"];
    expect([...fields, "confirm-value", "confirm-sl", "confirm-tp"].every((f) => isTicketField(f))).toBe(
      true,
    );
    expect([undefined, "", "size", "confirm"].some((f) => isTicketField(f))).toBe(false);
  });
});

describe("marketplace", () => {
  it("lists the sample cards", () => {
    expect(cards.map((c) => `${c.kind}/${c.name}/${c.by}/${String(c.code)}`)).toEqual([
      "Theme/Ember/mara.k/false",
      "Study set/Trend kit/ortiz/false",
      "Plugin/Session boxes/tkd/true",
      "Plugin/Range bars/ilse/true",
    ]);
  });
});

describe("ticketText", () => {
  it("shows the order ticket's numbers", () => {
    expect(ticketText(initialOrders())).toEqual({
      entry: "95,982.0",
      sl: "95,282.0",
      tp1: "97,082.0",
      tp2: "97,882.0",
      "pl-sl": "−$175",
      "pl-tp1": "+$138",
      "pl-tp2": "+$238",
      rr: "2.1 : 1",
      "confirm-value": "≈ $23,996",
      "confirm-sl": "95,282.0  −$175",
      "confirm-tp": "97,082.0 · 97,882.0",
    });
  });

  it("never shows a negative or undefined ratio", () => {
    expect(ticketText({ entry: 100, sl: 100, tp1: 200, tp2: 300 }).rr).toBe("0.0 : 1");
    expect(ticketText({ entry: 100, sl: 90, tp1: 80, tp2: 70 }).rr).toBe("0.0 : 1");
    expect(ticketText({ entry: 100, sl: 96, tp1: 104, tp2: 112 }).rr).toBe("2.0 : 1");
  });
});

describe("themeFileExcerpt", () => {
  it("prints a base theme", () => {
    expect(markup(themeFileExcerpt("graphite", "dark", false))).toBe(`{
  <k>"name"</k>: <s>"Graphite"</s>,
  <k>"base"</k>: <n>null</n>,
  <k>"tokens"</k>: {
    <k>"radius-panel"</k>: <s>"8px"</s>,
    <k>"price-readout"</k>: <s>"32px"</s>,
    <k>"candle-up-body"</k>: <s>"{up}"</s>
  },
  <k>"dark"</k>: {
    <k>"bg"</k>: <s>"#121212"</s>,
    <k>"text"</k>: <s>"#ECECEC"</s>,
    <k>"up"</k>: <s>"#35C38F"</s>,
    <k>"down"</k>: <s>"#FB7680"</s>,
    <k>"grid"</k>: <s>"#222222"</s>,
    <c>…</c>
  }
}`);
  });

  it("prints an inheriting theme and the hollow look", () => {
    const text = markup(themeFileExcerpt("paper", "light", false));
    expect(text).toContain(`<k>"base"</k>: <s>"graphite"</s>,`);
    expect(text).toContain(`<k>"light"</k>: {\n    <k>"bg"</k>: <s>"#F8F4EA"</s>,`);
    expect(text).toContain(`<k>"radius-panel"</k>: <s>"4px"</s>,`);
    expect(markup(themeFileExcerpt("graphite", "dark", true))).toContain(
      `<k>"candle-up-body"</k>: <s>"none"</s>\n  },`,
    );
  });

  it("adds no stray text", () => {
    expect(themeFileExcerpt("graphite", "dark", false).filter(([text]) => text === "")).toHaveLength(2);
  });
});

const closing = (...list: number[]): Candle[] => list.map((c) => ({ t: 0, o: c, h: c, l: c, c, v: 1 }));

describe("rangeBars", () => {
  it("steps a fixed size from the starting close", () => {
    expect(rangeBars(closing(100, 105, 95), 2, 0)).toEqual([
      [100, 102],
      [102, 104],
      [104, 102],
      [102, 100],
      [100, 98],
      [98, 96],
    ]);
  });

  it("closes a bar on an exact move and starts where asked", () => {
    expect(rangeBars(closing(50, 100, 104), 2, 1)).toEqual([
      [100, 102],
      [102, 104],
    ]);
    expect(rangeBars(closing(100, 101), 2, 0)).toEqual([]);
  });
});
