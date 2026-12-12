// What a code item may do, in the manifest's terms (engine ADR 0012) and in plain words, and
// where its data comes from and goes to. The item page and the cards read these.

/** One manifest permission. Data items have none: they never run code. */
export type Permission =
  | { readonly kind: "net"; readonly hosts: readonly string[] }
  | { readonly kind: "user-hosts" }
  | { readonly kind: "storage" }
  | { readonly kind: "secrets"; readonly names: readonly string[] }
  | { readonly kind: "orders"; readonly live: boolean }
  | { readonly kind: "read-graph" }
  | { readonly kind: "notify" }
  | { readonly kind: "clipboard" }
  | { readonly kind: "files" }
  | {
      readonly kind: "bus";
      readonly publish: readonly string[];
      readonly subscribe: readonly string[];
    };

/** What a script or plugin is for, which sets the ends of its data flow. */
export type Role = "indicator" | "drawing" | "strategy" | "source" | "sink" | "panel";

/** Permissions that take no arguments. */
type Plain = Exclude<Permission["kind"], "net" | "secrets" | "orders" | "bus">;

function busParts(p: Extract<Permission, { kind: "bus" }>, publish: string, subscribe: string): string[] {
  const parts: string[] = [];
  if (p.publish.length > 0) parts.push(`${publish} ${p.publish.join(", ")}`);
  if (p.subscribe.length > 0) parts.push(`${subscribe} ${p.subscribe.join(", ")}`);
  return parts;
}

const plainLabels: Readonly<Record<Plain, string>> = {
  "user-hosts": "user-hosts",
  storage: "storage",
  "read-graph": "read-graph",
  notify: "notify",
  clipboard: "clipboard",
  files: "files: pick",
};

/** The permission as the manifest writes it, such as `orders: live`. Also its identity. */
export function permissionLabel(p: Permission): string {
  if (p.kind === "net") return `net: ${p.hosts.join(", ")}`;
  if (p.kind === "secrets") return `secrets: ${p.names.join(", ")}`;
  if (p.kind === "orders") return p.live ? "orders: live" : "orders: paper";
  if (p.kind === "bus") return `bus: ${busParts(p, "publish", "subscribe").join("; ")}`;
  return plainLabels[p.kind];
}

const plainWordsOf: Readonly<Record<Plain, string>> = {
  "user-hosts": "Connect to hosts you name",
  storage: "Keep its own data",
  "read-graph": "Read other studies",
  notify: "Show notifications",
  clipboard: "Use the clipboard",
  files: "Open files you pick",
};

/** The permission in plain words, as the app's permission prompt says it. */
export function plainWords(p: Permission): string {
  if (p.kind === "net") return `Connect to ${p.hosts.join(", ")}`;
  if (p.kind === "secrets") return `Use your saved ${p.names.join(", ")}`;
  if (p.kind === "orders") return p.live ? "Place live orders" : "Place paper orders";
  if (p.kind === "bus") {
    return busParts(p, "Send", "Receive")
      .map((part) => `${part} messages`)
      .join(", ");
  }
  return plainWordsOf[p.kind];
}

/** A plugin with more than this many `net` hosts counts as wide network access. */
const wideNet = 3;

/**
 * Live orders, secrets and wide network access put a plugin in the verified tier: reviewed by
 * hand and switchable off remotely (VISION §7).
 */
export function isRisky(p: Permission): boolean {
  if (p.kind === "orders") return p.live;
  if (p.kind === "net") return p.hosts.length > wideNet;
  return p.kind === "secrets" || p.kind === "user-hosts";
}

export interface Changes {
  added: Permission[];
  removed: Permission[];
}

/** What changed from one release's permissions to the next's; a changed host list is both. */
export function changes(before: readonly Permission[], after: readonly Permission[]): Changes {
  const had = new Set(before.map((p) => permissionLabel(p)));
  const has = new Set(after.map((p) => permissionLabel(p)));
  return {
    added: after.filter((p) => !had.has(permissionLabel(p))),
    removed: before.filter((p) => !has.has(permissionLabel(p))),
  };
}

export interface FlowNode {
  label: string;
  /** Needs the verified tier. */
  risky: boolean;
}

export interface Flow {
  inputs: FlowNode[];
  outputs: FlowNode[];
}

const node = (label: string, risky = false): FlowNode => ({ label, risky });

/** Where a code item's data comes from and where it goes, for the item page's diagram. */
export function flowOf(role: Role, permissions: readonly Permission[]): Flow {
  const inputs: FlowNode[] = [];
  const outputs: FlowNode[] = [];
  if (role === "source") outputs.push(node("Chart data"));
  else if (role !== "sink") inputs.push(node("Chart data"));
  if (role === "indicator" || role === "drawing" || role === "strategy") outputs.push(node("Chart"));
  if (role === "panel") outputs.push(node("Its panel"));
  for (const p of permissions) {
    const risky = isRisky(p);
    switch (p.kind) {
      case "net":
        (role === "source" ? inputs : outputs).push(...p.hosts.map((host) => node(host, risky)));
        break;
      case "user-hosts":
        outputs.push(node("Hosts you name", risky));
        break;
      case "secrets":
        inputs.push(...p.names.map((name) => node(`Saved ${name}`, risky)));
        break;
      case "orders":
        outputs.push(node(p.live ? "Live orders" : "Paper orders", risky));
        break;
      case "read-graph":
        inputs.push(node("Other studies"));
        break;
      case "files":
        inputs.push(node("Files you pick"));
        break;
      case "notify":
        outputs.push(node("Notifications"));
        break;
      case "clipboard":
        outputs.push(node("Clipboard"));
        break;
      case "storage":
        outputs.push(node("Its storage"));
        break;
      case "bus":
        inputs.push(...p.subscribe.map((topic) => node(`${topic} messages`)));
        outputs.push(...p.publish.map((topic) => node(`${topic} messages`)));
        break;
    }
  }
  return { inputs, outputs };
}
