import { describe, expect, it } from "vitest";
import {
  changes,
  flowOf,
  isRisky,
  permissionLabel,
  plainWords,
  type Permission,
  type Role,
} from "./permissions.ts";

const net: Permission = { kind: "net", hosts: ["a.example", "b.example"] };
const wide: Permission = { kind: "net", hosts: ["a.example", "b.example", "c.example", "d.example"] };
const three: Permission = { kind: "net", hosts: ["a.example", "b.example", "c.example"] };
const secrets: Permission = { kind: "secrets", names: ["token", "key"] };
const paper: Permission = { kind: "orders", live: false };
const live: Permission = { kind: "orders", live: true };
const bus: Permission = { kind: "bus", publish: ["signal", "tick"], subscribe: ["alert", "fill"] };
const simple: Permission[] = [
  { kind: "user-hosts" },
  { kind: "storage" },
  { kind: "read-graph" },
  { kind: "notify" },
  { kind: "clipboard" },
  { kind: "files" },
];

describe("permissionLabel", () => {
  it("writes each permission as the manifest does", () => {
    expect([net, secrets, paper, live, bus, ...simple].map((p) => permissionLabel(p))).toEqual([
      "net: a.example, b.example",
      "secrets: token, key",
      "orders: paper",
      "orders: live",
      "bus: publish signal, tick; subscribe alert, fill",
      "user-hosts",
      "storage",
      "read-graph",
      "notify",
      "clipboard",
      "files: pick",
    ]);
  });

  it("leaves out an empty side of the bus", () => {
    expect(permissionLabel({ kind: "bus", publish: [], subscribe: ["alert"] })).toBe("bus: subscribe alert");
    expect(permissionLabel({ kind: "bus", publish: ["x"], subscribe: [] })).toBe("bus: publish x");
  });
});

describe("plainWords", () => {
  it("says each permission in plain words", () => {
    expect([net, secrets, paper, live, bus, ...simple].map((p) => plainWords(p))).toEqual([
      "Connect to a.example, b.example",
      "Use your saved token, key",
      "Place paper orders",
      "Place live orders",
      "Send signal, tick messages, Receive alert, fill messages",
      "Connect to hosts you name",
      "Keep its own data",
      "Read other studies",
      "Show notifications",
      "Use the clipboard",
      "Open files you pick",
    ]);
  });

  it("says only the side of the bus that is used", () => {
    expect(plainWords({ kind: "bus", publish: [], subscribe: ["alert"] })).toBe("Receive alert messages");
  });
});

describe("isRisky", () => {
  it("marks live orders, secrets, hosts you name and wide network access", () => {
    expect([live, secrets, { kind: "user-hosts" } as const, wide].every((p) => isRisky(p))).toBe(true);
  });

  it("leaves the rest", () => {
    expect([paper, net, three, bus, ...simple.slice(1)].some((p) => isRisky(p))).toBe(false);
  });
});

describe("changes", () => {
  it("lists what a release added and removed", () => {
    expect(changes([paper, { kind: "storage" }], [live, { kind: "storage" }, { kind: "notify" }])).toEqual({
      added: [live, { kind: "notify" }],
      removed: [paper],
    });
  });

  it("is empty when nothing changed", () => {
    expect(changes([net], [{ kind: "net", hosts: ["a.example", "b.example"] }])).toEqual({
      added: [],
      removed: [],
    });
  });
});

function labels(role: Role, permissions: Permission[]) {
  const flow = flowOf(role, permissions);
  return { inputs: flow.inputs.map((n) => n.label), outputs: flow.outputs.map((n) => n.label) };
}

describe("flowOf", () => {
  it("draws indicators, drawings and strategies from chart data onto the chart", () => {
    for (const role of ["indicator", "drawing", "strategy"] as const) {
      expect(labels(role, [])).toEqual({ inputs: ["Chart data"], outputs: ["Chart"] });
    }
  });

  it("feeds a panel from chart data", () => {
    expect(labels("panel", [])).toEqual({ inputs: ["Chart data"], outputs: ["Its panel"] });
  });

  it("brings a source's hosts and files in as chart data", () => {
    expect(labels("source", [net, { kind: "files" }])).toEqual({
      inputs: ["a.example", "b.example", "Files you pick"],
      outputs: ["Chart data"],
    });
  });

  it("sends a sink's messages out", () => {
    expect(labels("sink", [secrets, bus, net, { kind: "user-hosts" }])).toEqual({
      inputs: ["Saved token", "Saved key", "alert messages", "fill messages"],
      outputs: ["signal messages", "tick messages", "a.example", "b.example", "Hosts you name"],
    });
  });
});

describe("flowOf with permissions", () => {
  it("follows the other permissions", () => {
    expect(
      labels("indicator", [
        paper,
        live,
        { kind: "read-graph" },
        { kind: "notify" },
        { kind: "clipboard" },
        { kind: "storage" },
      ]),
    ).toEqual({
      inputs: ["Chart data", "Other studies"],
      outputs: ["Chart", "Paper orders", "Live orders", "Notifications", "Clipboard", "Its storage"],
    });
  });

  it("marks the risky ends", () => {
    const flow = flowOf("sink", [secrets, live, wide, net, { kind: "user-hosts" }, { kind: "notify" }]);
    const risky = (nodes: typeof flow.inputs) => nodes.filter((n) => n.risky).map((n) => n.label);
    expect(risky(flow.inputs)).toEqual(["Saved token", "Saved key"]);
    expect(risky(flow.outputs)).toEqual([
      "Live orders",
      "a.example",
      "b.example",
      "c.example",
      "d.example",
      "Hosts you name",
    ]);
    expect(flowOf("indicator", [{ kind: "read-graph" }]).inputs.some((n) => n.risky)).toBe(false);
  });
});
