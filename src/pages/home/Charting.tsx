import { ChartHost } from "../../components/ChartHost.tsx";
import { Readout } from "../../components/Readout.tsx";
import { PauseIcon, PlayIcon } from "../../components/icons.tsx";
import { readoutValues } from "../../lib/chart/readout.ts";
import {
  candles,
  drawingChips,
  indicatorChips,
  initialTools,
  lastIndex,
  type ToolKey,
} from "../../lib/home.ts";

const panes = [
  ["none", "None"],
  ["rsi", "RSI"],
  ["adx", "ADX"],
  ["macd", "MACD"],
] as const;

function Chips({ chips }: { chips: ReadonlyArray<readonly [ToolKey, string]> }) {
  const tools = initialTools();
  return (
    <div class="grp">
      {chips.map(([key, label]) => (
        <button
          key={key}
          type="button"
          class="chip"
          data-tool={key}
          aria-pressed={tools[key] === true ? "true" : "false"}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function PanePicker() {
  const { pane } = initialTools();
  return (
    <div class="grp">
      <span>Pane</span>
      <div class="seg">
        {panes.map(([key, label]) => (
          <button key={key} type="button" data-pane={key} aria-pressed={pane === key ? "true" : "false"}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Replay() {
  return (
    <div class="replay">
      <button type="button" class="btn btn-quiet" data-play aria-label="Play replay" aria-pressed="false">
        <span class="when-off">
          <PlayIcon />
          Replay
        </span>
        <span class="when-on">
          <PauseIcon />
          Pause
        </span>
      </button>
      <input
        type="range"
        min="40"
        max={String(lastIndex)}
        value={String(lastIndex)}
        aria-label="Replay position"
        data-scrub
      />
      <span class="t" data-scrub-t>
        Live
      </span>
    </div>
  );
}

export function Charting() {
  return (
    <section class="pane" id="charting" data-section="charting">
      <div class="phead">
        <h2>Every tool on the chart</h2>
        <p>Indicators, drawings, profile, replay.</p>
      </div>
      <div class="toolbar">
        <Chips chips={indicatorChips} />
        <PanePicker />
      </div>
      <div class="toolbar">
        <Chips chips={drawingChips} />
      </div>
      <div class="stage c-stage">
        <ChartHost name="tools" label="Chart with indicators and drawings" />
        <Readout name="BTC-USD" meta="Sample · 1h" values={readoutValues(candles)} />
      </div>
      <Replay />
    </section>
  );
}
