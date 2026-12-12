import { CodeParts } from "../../components/Code.tsx";
import { Switch } from "../../components/Switch.tsx";
import { SealIcon } from "../../components/icons.tsx";
import { highlight } from "../../lib/code.ts";
import { cards } from "../../lib/home.ts";

const plugins = [
  ["Candles", "chart.candles", ["chart"], "0.3%", true],
  ["Volume profile", "chart.vrvp", ["chart"], "0.6%", true],
  ["ChartScript", "script.chartscript", ["chart", "alerts"], "1.1%", true],
  ["Session boxes", "community", ["chart"], "0.2%", true],
  ["Replay", "panel.replay", ["chart"], "0.1%", true],
  ["Paper broker", "broker.paper", ["orders: paper"], "0.2%", true],
  ["AI analysis", "ai.analysis", ["net: 1 host"], "0.0%", false],
] as const;

const rust = `<k>fn</k> sma(settings: &Settings) -> Result<Recomputed<Sma>, String> {
    <k>let</k> column = settings.str(<s>"column"</s>)?;
    <k>let</k> period = u32::try_from(settings.int(<s>"period"</s>)?).unwrap_or(<n>0</n>);
    <k>let</k> sma = Sma::new(column, period)
        .ok_or(<s>"the period must be from 1 to u32::MAX"</s>)?;
    Ok(Recomputed::new(sma))
}

achart_sdk::compute_plugin!(
    sma, id = <s>"achart.sma"</s>, settings = SETTINGS
);`;

function Manager() {
  return (
    <div class="box pm">
      <h3>
        <span class="trusted">
          <span class="mark-trust" />
          Plugin manager
        </span>
        <span>WASM</span>
      </h3>
      <div class="rows">
        {plugins.map(([name, id, permissions, cpu, on]) => (
          <div key={id} class="row">
            <span>
              {name}
              <small>{id}</small>
            </span>
            <span class="perms">
              {permissions.map((p) => (
                <span key={p}>{p}</span>
              ))}
            </span>
            <span class="cpu">{cpu}</span>
            <Switch on={on} label={name} />
          </div>
        ))}
      </div>
    </div>
  );
}

function Source() {
  return (
    <div class="box">
      <div class="tabs" role="tablist">
        <button type="button" role="tab" aria-selected="true">
          Rust
        </button>
        <span class="file">plugins/sma/src/lib.rs</span>
      </div>
      <pre class="code">
        <CodeParts parts={highlight(rust)} />
      </pre>
    </div>
  );
}

function Request() {
  return (
    <div class="box">
      <h3>
        <span class="trusted">
          <span class="mark-trust" />
          Session boxes wants to
        </span>
        <span>Permission</span>
      </h3>
      <div class="rows">
        <div class="row">Read chart data</div>
        <div class="row">Draw on the chart</div>
      </div>
      <div class="acts">
        <a class="link" href="/docs/build/plugins/first-plugin/">
          Write a plugin
        </a>
        <button type="button" class="btn btn-quiet">
          Deny
        </button>
        <button type="button" class="btn btn-primary">
          Allow
        </button>
      </div>
    </div>
  );
}

function Cards() {
  return (
    <div class="cards">
      {cards.map((card, i) => (
        <a
          key={card.name}
          class="card"
          href="/marketplace/"
          aria-label={`${card.kind}: ${card.name} by ${card.by}`}
        >
          <canvas data-card={String(i)} aria-hidden="true" />
          <span class="meta">
            <span class="kd">{card.kind}</span>
            <span class="nm">{card.name}</span>
            <span class="by">{card.by}</span>
            <span class="runs">
              {card.code ? <SealIcon /> : null}
              {card.code ? "Signed · 1 permission" : "Data"}
            </span>
          </span>
        </a>
      ))}
    </div>
  );
}

export function Plugins() {
  return (
    <section class="pane" id="plugins" data-section="plugins">
      <div class="phead">
        <h2>Plugins, sandboxed</h2>
        <p>Each gets only what you approve.</p>
      </div>
      <div class="plug">
        <Manager />
        <div class="col">
          <Source />
          <Request />
        </div>
      </div>
      <Cards />
      <p class="mfoot">
        <span>Marketplace planned</span>
        <span>Data items never run code</span>
        <span>Nobody pays for a place</span>
      </p>
    </section>
  );
}
