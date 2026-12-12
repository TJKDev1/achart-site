// One listing's page: what it is, what it looks like, what it may do and how that changed.
// src/client/marketplace-item.ts draws the chart preview.
import { ChartHost } from "../../components/ChartHost.tsx";
import { CheckIcon, DownloadIcon, SealIcon } from "../../components/icons.tsx";
import { catalogue } from "../../lib/marketplace/catalogue.ts";
import type { Item, ThemeItem } from "../../lib/marketplace/types.ts";
import { isCode, kindName, latest, published, tierOf } from "../../lib/marketplace/item.ts";
import { resolveItemTheme } from "../../lib/marketplace/theme.ts";
import { modes } from "../../lib/theme/ids.ts";
import { itemPath, LayoutGrid } from "./Card.tsx";
import { Contents, Flow, Permissions, Versions } from "./Sections.tsx";

function Head({ item }: { item: Item }) {
  const version = latest(item.releases).version;
  return (
    <header class="ihead">
      <div>
        <h1>{item.name}</h1>
        <p class="imeta">
          <span>{kindName(item.kind)}</span>
          <span>{item.author}</span>
          <span class="num">{version}</span>
          <span>{item.licence}</span>
        </p>
        <p class="isum">{item.summary}</p>
      </div>
      <div class="iacts">
        <span class="tag preview" title="The marketplace isn't open yet">
          Preview
        </span>
        <button type="button" class="btn btn-quiet" disabled>
          <DownloadIcon />
          Download file
        </button>
        <button type="button" class="btn btn-primary" disabled>
          Open in AChart
        </button>
      </div>
    </header>
  );
}

const swatchKeys = ["bg", "surface", "text", "up", "down", "series-1", "series-2"] as const;

/** The theme's colours in both modes; CSS shows the current mode's. */
function Swatches({ item }: { item: ThemeItem }) {
  const resolved = modes.map((mode) => [mode, resolveItemTheme(item, mode)] as const);
  return (
    <ul class="swatches">
      {swatchKeys.map((key) => (
        <li key={key} style={Object.fromEntries(resolved.map(([mode, t]) => [`--sw-${mode}`, t[key]]))}>
          <i />
          <span>{key}</span>
          {resolved.map(([mode, t]) => (
            <code key={mode} class={`in-${mode}`}>
              {t[key]}
            </code>
          ))}
        </li>
      ))}
    </ul>
  );
}

function Preview({ item }: { item: Item }) {
  if (item.kind === "layout") {
    return (
      <div class="ipv">
        <LayoutGrid item={item} big />
      </div>
    );
  }
  if (item.kind === "plugin" && item.draws === undefined) return null;
  return (
    <div class="ipv-wrap">
      <div class="stage ipv">
        <ChartHost name="item" label={`${item.name} on a sample chart`} />
      </div>
      {item.kind === "theme" ? <Swatches item={item} /> : null}
    </div>
  );
}

function Trust({ item }: { item: Item }) {
  const tier = tierOf(item);
  if (tier === "data") {
    return (
      <ul class="trust">
        <li>
          <CheckIcon />
          Data only
        </li>
        <li class="muted">Data items never run code</li>
      </ul>
    );
  }
  return (
    <ul class="trust">
      <li>
        <SealIcon />
        Signed
      </li>
      <li>
        <CheckIcon />
        Reproducible build
      </li>
      {tier === "verified" ? (
        <li class="verified">
          <SealIcon />
          Verified
          <small>Reviewed by hand</small>
        </li>
      ) : null}
    </ul>
  );
}

function Facts({ item }: { item: Item }) {
  const facts: Array<readonly [string, string]> = [
    ["Kind", kindName(item.kind)],
    ["Version", latest(item.releases).version],
    ["Updated", latest(item.releases).date],
    ["Published", published(item)],
    ["Licence", item.licence],
  ];
  return (
    <dl class="facts-i">
      {facts.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd class="num">{value}</dd>
        </div>
      ))}
      {item.source === undefined ? null : (
        <div>
          <dt>Source</dt>
          <dd>
            <a class="link" href={item.source}>
              {item.author}/{item.source.split("/").at(-1)}
            </a>
          </dd>
        </div>
      )}
    </dl>
  );
}

function ItemPage({ item }: { item: Item }) {
  return (
    <div class="wrap item" data-item-page={item.id}>
      <nav class="crumb" aria-label="Breadcrumb">
        <a href="/marketplace/">Marketplace</a>
        <span aria-hidden="true">/</span>
        <span>{kindName(item.kind, true)}</span>
      </nav>
      <Head item={item} />
      <div class="igrid">
        <div class="imain">
          <Preview item={item} />
          {isCode(item) ? <Flow item={item} /> : null}
          {isCode(item) ? <Permissions item={item} /> : null}
          <Contents item={item} />
          <Versions item={item} />
        </div>
        <aside class="iside" aria-label="About">
          <Trust item={item} />
          <Facts item={item} />
        </aside>
      </div>
    </div>
  );
}

/** A page for every listing, at /marketplace/<id>/ (src/pages.tsx lists them). */
export const itemPages = catalogue.map((item) => ({
  path: itemPath(item),
  title: item.name,
  description: `${kindName(item.kind)} by ${item.author}. ${item.summary}`,
  scripts: ["src/client/marketplace-item.ts"],
  body: () => <ItemPage item={item} />,
}));
