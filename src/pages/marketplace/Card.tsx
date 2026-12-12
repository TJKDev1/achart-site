import { SealIcon } from "../../components/icons.tsx";
import type { Item, LayoutItem, PluginItem } from "../../lib/marketplace/types.ts";
import { kindName, permissionsOf, tierOf } from "../../lib/marketplace/item.ts";

export const itemPath = (item: Item) => `/marketplace/${item.id}/`;

/** A layout's panes as a small CSS grid; no script needed. */
export function LayoutGrid({ item, big = false }: { item: LayoutItem; big?: boolean }) {
  const areas = item.rows.map((row) => `"${row}"`).join(" ");
  return (
    <span class={big ? "lay lay-big" : "lay"} style={{ gridTemplateAreas: areas }}>
      {item.cells.map(([area, label]) => (
        <i key={area} style={{ gridArea: area }}>
          {label}
        </i>
      ))}
    </span>
  );
}

/** A plugin that draws nothing shows its manifest, with each permission by kind only. */
function Manifest({ item }: { item: PluginItem }) {
  const asks = permissionsOf(item).map((p) => p.kind);
  return (
    <span class="pv-mono">
      <b>{item.plugin}</b>
      {`\nrole     ${item.role}\nlicence  ${item.licence}\nasks     ${asks.length === 0 ? "nothing" : asks.join(", ")}`}
    </span>
  );
}

function Preview({ item }: { item: Item }) {
  if (item.kind === "layout") return <LayoutGrid item={item} />;
  if (item.kind === "plugin" && item.draws === undefined) return <Manifest item={item} />;
  return <canvas data-thumb={item.id} aria-hidden="true" />;
}

/** The trust line: data, or code that is signed, and verified when it asks for risky things. */
function Runs({ item }: { item: Item }) {
  const tier = tierOf(item);
  if (tier === "data") return <span class="runs">Data</span>;
  const count = permissionsOf(item).length;
  const asks = count === 0 ? "" : ` · ${count} permission${count === 1 ? "" : "s"}`;
  return (
    <span class={tier === "verified" ? "runs verified" : "runs"}>
      <SealIcon />
      {tier === "verified" ? "Verified" : "Signed"}
      {asks}
    </span>
  );
}

export function Card({ item }: { item: Item }) {
  return (
    <li class="mcard" data-item={item.id}>
      <a href={itemPath(item)}>
        <span class="pv">
          <Preview item={item} />
        </span>
        <span class="meta">
          <span class="kd">{kindName(item.kind)}</span>
          <span class="nm">{item.name}</span>
          <span class="by">{item.author}</span>
          <Runs item={item} />
        </span>
      </a>
    </li>
  );
}
