import { ChartHost } from "../../components/ChartHost.tsx";
import { CodeParts } from "../../components/Code.tsx";
import { Readout } from "../../components/Readout.tsx";
import { Switch } from "../../components/Switch.tsx";
import { CheckIcon } from "../../components/icons.tsx";
import { readoutValues } from "../../lib/chart/readout.ts";
import { candles, themeFileExcerpt } from "../../lib/home.ts";
import { resolveTheme } from "../../lib/theme/resolve.ts";
import { defaultTheme, modes, themeIds, themeName, type ThemeId } from "../../lib/theme/themes.ts";

const levels = [
  "Preferences",
  "Design tokens",
  "Object settings",
  "Layout",
  "No-code logic",
  "Scripting",
  "Plugins",
  "Shells",
];

// A theme's swatch in both modes; CSS picks the current one, so it's right before any script runs.
function swatchStyle(id: ThemeId): Record<string, string> {
  const style: Record<string, string> = {};
  for (const mode of modes) {
    const t = resolveTheme(id, mode);
    style[`--sw-bg-${mode}`] = t.bg;
    style[`--sw-edge-${mode}`] = t.divider;
    style[`--sw-up-${mode}`] = t["candle-up-border"];
    style[`--sw-down-${mode}`] = t["candle-down-body"];
  }
  return style;
}

function Swatch({ id }: { id: ThemeId }) {
  const up = resolveTheme(id, "dark")["candle-up-body"] === "none" ? "u hol" : "u";
  return (
    <span class="sw" style={swatchStyle(id)}>
      <i class={up} />
      <i class="d" />
      <i class={up} />
    </span>
  );
}

function Themes() {
  return (
    <div class="box">
      <h3>Theme</h3>
      <div class="tlist" data-swatches>
        {themeIds.map((id) => (
          <button
            key={id}
            type="button"
            class="trow"
            data-set-theme={id}
            aria-pressed={id === defaultTheme ? "true" : "false"}
          >
            <Swatch id={id} />
            {themeName(id)}
            <CheckIcon />
          </button>
        ))}
      </div>
    </div>
  );
}

function Preferences() {
  return (
    <div class="box">
      <h3>Preferences</h3>
      <div class="rows">
        <div class="row">
          Mode
          <div class="seg">
            <button type="button" data-set-mode="dark" aria-pressed="true">
              Dark
            </button>
            <button type="button" data-set-mode="light" aria-pressed="false">
              Light
            </button>
          </div>
        </div>
        <div class="row">
          Candles
          <div class="seg">
            <button type="button" data-body="filled" aria-pressed="true">
              Filled
            </button>
            <button type="button" data-body="hollow" aria-pressed="false">
              Hollow
            </button>
          </div>
        </div>
        <div class="row">
          Red up <Switch on={false} label="Red up" name="red-up" />
        </div>
      </div>
    </div>
  );
}

function ThemeFile() {
  return (
    <div class="col">
      <div class="box">
        <h3>
          Theme file <span data-fname>{defaultTheme}.json</span>
        </h3>
        <pre class="code" data-json>
          <CodeParts parts={themeFileExcerpt(defaultTheme, "dark", false)} />
        </pre>
      </div>
    </div>
  );
}

function Levels() {
  return (
    <div class="levels">
      <div class="scale">
        {levels.map((name, i) => (
          <div key={name} class="lv" data-lv={String(i)}>
            <b>{i}</b>
            {name}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Customize() {
  return (
    <section class="pane" id="customize" data-section="customize">
      <div class="phead">
        <h2>Make it yours</h2>
        <p>The whole page follows.</p>
      </div>
      <div class="custom">
        <div class="col">
          <Themes />
          <Preferences />
        </div>
        <div class="stage k-stage">
          <Readout name="BTC-USD" meta="Sample · 1h" values={readoutValues(candles)} ohlc={false} />
          <ChartHost name="custom" label="The chart in the chosen theme" />
        </div>
        <ThemeFile />
      </div>
      <Levels />
    </section>
  );
}
