// The home page's sample data and the text derived from it. Shared by the prerendered markup and
// the browser code, so both show the same numbers.
import { at, makeCandles, type Candle } from "./chart/data.ts";
import type { ChartFeatures, OrderKey, Orders } from "./chart/features.ts";
import { formatPrice, formatWhole, signed } from "./chart/format.ts";
import type { CodePart } from "./code.ts";
import { rawColours, rawTokens } from "./theme/resolve.ts";
import { themeFiles, type Mode, type ThemeId } from "./theme/themes.ts";

export const candles = makeCandles();
export const lastIndex = candles.length - 1;
const last = at(candles, lastIndex);

export function initialOrders(): Orders {
  return {
    entry: Math.round(last.c - 650),
    sl: Math.round(last.c - 1350),
    tp1: Math.round(last.c + 450),
    tp2: Math.round(last.c + 1250),
  };
}

/** The tools chart's starting state. */
export function initialTools(): ChartFeatures {
  return { volume: true, avwap: true, volumeProfile: true, fib: true, pane: "rsi", cut: lastIndex };
}

export type ToolKey =
  | "ma"
  | "bb"
  | "ichimoku"
  | "avwap"
  | "volumeProfile"
  | "trend"
  | "channel"
  | "fib"
  | "zone"
  | "note";

export const indicatorChips: ReadonlyArray<readonly [ToolKey, string]> = [
  ["ma", "MA"],
  ["bb", "BB"],
  ["ichimoku", "Ichimoku"],
  ["avwap", "Anchored VWAP"],
  ["volumeProfile", "Volume profile"],
];

export const drawingChips: ReadonlyArray<readonly [ToolKey, string]> = [
  ["trend", "Trend line"],
  ["channel", "Channel"],
  ["fib", "Fib"],
  ["zone", "Zone"],
  ["note", "Note"],
];

export function isToolKey(value: string | undefined): value is ToolKey {
  return [...indicatorChips, ...drawingChips].some(([key]) => key === value);
}

const orderSize = 0.25;

export type TicketField =
  | OrderKey
  | "pl-sl"
  | "pl-tp1"
  | "pl-tp2"
  | "rr"
  | "confirm-value"
  | "confirm-sl"
  | "confirm-tp";

const ticketFields: readonly TicketField[] = [
  "entry",
  "sl",
  "tp1",
  "tp2",
  "pl-sl",
  "pl-tp1",
  "pl-tp2",
  "rr",
  "confirm-value",
  "confirm-sl",
  "confirm-tp",
];

export function isTicketField(value: string | undefined): value is TicketField {
  return ticketFields.some((field) => field === value);
}

/** Every number on the order ticket and its confirmation, as shown. */
const money = (v: number) => signed(v, formatWhole, "$");

export function ticketText(orders: Orders): Record<TicketField, string> {
  const pl = (key: "sl" | "tp1" | "tp2") =>
    (orders[key] - orders.entry) * orderSize * (key === "sl" ? 1 : 0.5);
  const risk = Math.abs(pl("sl"));
  const reward = pl("tp1") + pl("tp2");
  return {
    entry: formatPrice(orders.entry),
    sl: formatPrice(orders.sl),
    tp1: formatPrice(orders.tp1),
    tp2: formatPrice(orders.tp2),
    "pl-sl": money(pl("sl")),
    "pl-tp1": money(pl("tp1")),
    "pl-tp2": money(pl("tp2")),
    rr: `${(risk ? Math.max(0, reward / risk) : 0).toFixed(1)} : 1`,
    "confirm-value": `≈ $${formatWhole(orders.entry * orderSize)}`,
    "confirm-sl": `${formatPrice(orders.sl)}  ${money(pl("sl"))}`,
    "confirm-tp": `${formatPrice(orders.tp1)} · ${formatPrice(orders.tp2)}`,
  };
}

const key = (k: string): CodePart => [`"${k}"`, "k"];
const str = (v: string): CodePart => [`"${v}"`, "s"];
// Stryker disable next-line StringLiteral: every theme builds on graphite, which sets every key
const written = (values: Readonly<Record<string, string>>, k: string): string => values[k] ?? "";

/** An excerpt of a theme file, as highlighted code. */
export function themeFileExcerpt(id: ThemeId, mode: Mode, hollow: boolean): CodePart[] {
  const file = themeFiles[id];
  const colours = rawColours(id, mode);
  const tokens = rawTokens(id);
  const entries = (pairs: Array<[string, string]>, indent: string): CodePart[] =>
    pairs.flatMap(
      ([k, v], i) =>
        [[indent, ""], key(k), [": ", ""], str(v), [i < pairs.length - 1 ? ",\n" : "", ""]] as CodePart[],
    );
  return [
    ["{\n  ", ""],
    key("name"),
    [": ", ""],
    str(file.name),
    [",\n  ", ""],
    key("base"),
    [": ", ""],
    file.base === null ? ["null", "n"] : str(file.base),
    [",\n  ", ""],
    key("tokens"),
    [": {\n", ""],
    ...entries(
      [
        ["radius-panel", written(tokens, "radius-panel")],
        ["price-readout", written(tokens, "price-readout")],
        ["candle-up-body", hollow ? "none" : written(tokens, "candle-up-body")],
      ],
      "    ",
    ),
    ["\n  },\n  ", ""],
    key(mode),
    [": {\n", ""],
    ...entries(
      (["bg", "text", "up", "down", "grid"] as const).map((k) => [k, written(colours, k)]),
      "    ",
    ),
    [",\n    ", ""],
    ["…", "c"],
    ["\n  }\n}", ""],
  ];
}

/** Marketplace sample cards; plugins.client.ts draws each one's thumbnail. */
export const cards = [
  { kind: "Theme", name: "Ember", by: "mara.k", code: false },
  { kind: "Study set", name: "Trend kit", by: "ortiz", code: false },
  { kind: "Plugin", name: "Session boxes", by: "tkd", code: true },
  { kind: "Plugin", name: "Range bars", by: "ilse", code: true },
] as const;

/** Range bars `size` apart, built from the closes of `data` from bar `from` on: [open, close] each. */
export function rangeBars(data: readonly Candle[], size: number, from: number): Array<[number, number]> {
  let price = at(data, from).c;
  const bars: Array<[number, number]> = [];
  for (const { c: close } of data.slice(from)) {
    while (Math.abs(close - price) >= size) {
      const next = price + Math.sign(close - price) * size;
      bars.push([price, next]);
      price = next;
    }
  }
  return bars;
}
