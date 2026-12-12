// Sample scripts and plugins, with the permissions each release asked for.
import type { Permission } from "./permissions.ts";
import type { CodeItem } from "./types.ts";
import { free, source } from "./listing.ts";

const storage: Permission = { kind: "storage" };
const notify: Permission = { kind: "notify" };
const alerts: Permission = { kind: "bus", publish: [], subscribe: ["alert"] };

export const codeItems: readonly CodeItem[] = [
  {
    id: "ema-cross",
    kind: "script",
    name: "EMA cross",
    author: "deniz",
    summary: "Labels each cross of EMA 9 and 21.",
    licence: "MIT",
    source: source("deniz", "ema-cross"),
    price: free,
    role: "indicator",
    code: `<k>indicator</k> <s>"EMA cross"</s> <k>on chart</k>

<k>let</k> f = ema(close, <n>9</n>)
<k>let</k> s = ema(close, <n>21</n>)

<k>when</k> crossover(f, s) {
    label(<s>"Up"</s>, price: low, color: up)
}`,
    draws: { emaCross: true },
    releases: [
      { version: "1.0.0", date: "2026-08-19", permissions: [] },
      { version: "1.2.0", date: "2026-11-11", permissions: [] },
    ],
  },
  {
    id: "cross-alerts",
    kind: "script",
    name: "Cross alerts",
    author: "kofi.a",
    summary: "Notifies you when the averages cross.",
    licence: "MIT",
    source: source("kofi.a", "cross-alerts"),
    price: free,
    role: "indicator",
    code: `<k>indicator</k> <s>"Cross alerts"</s> <k>on chart</k>

<k>let</k> f = ema(close, <n>9</n>)
<k>let</k> s = ema(close, <n>21</n>)

<k>when</k> crossover(f, s) {
    notify(<s>"EMA 9 crossed above 21"</s>)
}`,
    draws: { emaCross: true },
    releases: [
      { version: "1.0.0", date: "2026-09-30", permissions: [] },
      { version: "1.1.0", date: "2026-11-02", permissions: [notify] },
      { version: "1.1.1", date: "2026-11-24", permissions: [notify] },
    ],
  },
  {
    id: "ma-cross-strategy",
    kind: "script",
    name: "MA cross strategy",
    author: "h.tanaka",
    summary: "Trades the cross on paper.",
    licence: "MIT",
    source: source("h.tanaka", "ma-cross"),
    price: free,
    role: "strategy",
    code: `<k>strategy</k> <s>"MA cross"</s> <k>on chart</k>

<k>let</k> f = ema(close, <n>9</n>)
<k>let</k> s = ema(close, <n>21</n>)

<k>when</k> crossover(f, s) {
    enter(long, size: <n>25</n>%)
}`,
    draws: { emaCross: true, orders: true },
    releases: [
      { version: "0.1.0", date: "2026-10-04", permissions: [] },
      { version: "0.2.0", date: "2026-10-21", permissions: [{ kind: "orders", live: false }] },
      { version: "1.0.0", date: "2026-12-02", permissions: [{ kind: "orders", live: false }] },
    ],
  },
  {
    id: "fib-levels",
    kind: "plugin",
    name: "Fib levels",
    author: "j.mbeki",
    summary: "Retracements with a trend line.",
    licence: "Apache-2.0",
    source: source("j.mbeki", "fib-levels"),
    price: free,
    role: "drawing",
    plugin: "community.fib-levels",
    draws: { fib: true, trend: true },
    releases: [
      { version: "0.5.0", date: "2026-09-08", permissions: [] },
      { version: "0.6.2", date: "2026-11-14", permissions: [] },
    ],
  },
  {
    id: "zones-and-notes",
    kind: "plugin",
    name: "Zones and notes",
    author: "lena.v",
    summary: "Mark a zone, pin a note to it.",
    licence: "MIT",
    source: source("lena.v", "zones"),
    price: free,
    role: "drawing",
    plugin: "community.zones",
    draws: { zone: true, note: true },
    releases: [
      { version: "1.0.0", date: "2026-08-25", permissions: [] },
      { version: "1.2.0", date: "2026-10-30", permissions: [storage] },
    ],
  },
  {
    id: "csv-import",
    kind: "plugin",
    name: "CSV import",
    author: "p.sato",
    summary: "Charts candles from your own files.",
    licence: "MIT",
    source: source("p.sato", "csv-import"),
    price: free,
    role: "source",
    plugin: "community.csv-source",
    releases: [
      { version: "1.0.0", date: "2026-07-15", permissions: [{ kind: "files" }] },
      { version: "2.0.1", date: "2026-11-20", permissions: [{ kind: "files" }, storage] },
    ],
  },
  {
    id: "trade-journal",
    kind: "plugin",
    name: "Trade journal",
    author: "kofi.a",
    summary: "Notes on each trade, kept locally.",
    licence: "GPL-3.0",
    source: source("kofi.a", "journal"),
    price: free,
    role: "panel",
    plugin: "community.journal",
    releases: [
      { version: "1.0.0", date: "2026-09-18", permissions: [storage] },
      { version: "1.1.0", date: "2026-11-26", permissions: [storage, { kind: "clipboard" }] },
    ],
  },
  {
    id: "webhook-alerts",
    kind: "plugin",
    name: "Webhook alerts",
    author: "mira",
    summary: "Sends fired alerts to your webhooks.",
    licence: "MIT",
    source: source("mira", "webhook-alerts"),
    price: free,
    role: "sink",
    plugin: "community.webhook-alerts",
    releases: [
      { version: "1.0.0", date: "2026-10-14", permissions: [{ kind: "user-hosts" }, storage, alerts] },
      { version: "1.1.0", date: "2026-11-02", permissions: [{ kind: "user-hosts" }, storage, alerts] },
      {
        version: "1.2.0",
        date: "2026-11-20",
        permissions: [{ kind: "user-hosts" }, storage, notify, alerts],
      },
      {
        version: "1.3.0",
        date: "2026-12-08",
        permissions: [{ kind: "user-hosts" }, storage, notify, alerts],
      },
    ],
  },
  {
    id: "signal-relay",
    kind: "plugin",
    name: "Signal relay",
    author: "o.lindqvist",
    summary: "Forwards alerts to a chat relay.",
    licence: "MPL-2.0",
    source: source("o.lindqvist", "signal-relay"),
    price: free,
    role: "sink",
    plugin: "community.signal-relay",
    releases: [
      {
        version: "0.3.0",
        date: "2026-10-26",
        permissions: [{ kind: "net", hosts: ["relay.example.net"] }, alerts],
      },
      {
        version: "0.4.0",
        date: "2026-11-28",
        permissions: [
          { kind: "net", hosts: ["relay.example.net"] },
          { kind: "secrets", names: ["relay-token"] },
          alerts,
        ],
      },
    ],
  },
  {
    id: "position-sizer",
    kind: "plugin",
    name: "Position sizer",
    author: "s.ruiz",
    summary: "Sizes orders from your stop and risk.",
    licence: "MIT",
    source: source("s.ruiz", "position-sizer"),
    price: free,
    role: "panel",
    plugin: "community.position-sizer",
    draws: { orders: true },
    releases: [
      { version: "0.8.0", date: "2026-09-10", permissions: [{ kind: "orders", live: false }, storage] },
      { version: "0.9.0", date: "2026-10-16", permissions: [{ kind: "orders", live: false }, storage] },
      { version: "1.0.0", date: "2026-11-25", permissions: [{ kind: "orders", live: true }, storage] },
      { version: "1.0.4", date: "2026-12-05", permissions: [{ kind: "orders", live: true }, storage] },
    ],
  },
];
