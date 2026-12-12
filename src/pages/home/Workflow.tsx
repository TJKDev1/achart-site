import { Switch } from "../../components/Switch.tsx";

const alerts = [
  ["Price", "BTC-USD crosses 97,000", true],
  ["Drawing", "Price touches trend line", true],
  ["Indicator", "RSI 14 above 70", false],
  ["When", "TP1 fills, move stop to entry", true],
  ["When", "Calendar event, close half", false],
] as const;

const movers = [
  ["SOL-USD", 4.21, 3],
  ["NVDA", 2.08, 5],
  ["BTC-USD", 1.92, 0],
  ["ETH-USD", -0.84, 7],
  ["AAPL", -0.41, 11],
] as const;

const calendar = [
  ["13:30", "US CPI", 3],
  ["15:00", "ISM services", 2],
  ["Thu", "ECB rate decision", 3],
] as const;

/** Window previews: name, left, top, width, height, first bar. */
const windows = [
  ["TA", "4%", "0", "60%", "62%", 20],
  ["Trade", "30%", "26%", "66%", "66%", 60],
  ["Home", "56%", "52%", "44%", "48%", 95],
] as const;

function Alerts() {
  return (
    <div class="box">
      <h3>
        Alerts <span>3 on</span>
      </h3>
      <div class="rows">
        {alerts.map(([kind, text, on]) => (
          <div key={text} class="row">
            <span class="kind">{kind}</span>
            <span class="alert-t">{text}</span>
            <Switch on={on} label={text} />
          </div>
        ))}
      </div>
    </div>
  );
}

function Impact({ level }: { level: number }) {
  return (
    <span class="imp">
      {[0, 1, 2].map((i) => (
        <i key={i} class={i < level ? "on" : ""} />
      ))}
      <span class="sr">Impact {level} of 3</span>
    </span>
  );
}

function Today() {
  return (
    <div class="box">
      <h3>
        Home <span>Today</span>
      </h3>
      <div class="rows">
        {movers.map(([symbol, change, seed]) => (
          <div key={symbol} class="row mv">
            <span>{symbol}</span>
            <canvas data-spark={String(seed)} data-dir={String(Math.sign(change))} aria-hidden="true" />
            <span class={`v ${change >= 0 ? "up" : "down"}`}>
              {change >= 0 ? "+" : "\u2212"}
              {Math.abs(change).toFixed(2)}%
            </span>
          </div>
        ))}
      </div>
      <div class="rows rows-ruled">
        {calendar.map(([time, event, impact]) => (
          <div key={event} class="row cal">
            <span class="num muted">{time}</span>
            <span>{event}</span>
            <Impact level={impact} />
          </div>
        ))}
      </div>
    </div>
  );
}

function Windows() {
  return (
    <div class="box">
      <h3>
        Windows <span>Restored on restart</span>
      </h3>
      <div class="wins">
        {windows.map(([name, left, top, width, height, from]) => (
          <div key={name} class="win" style={{ left, top, width, height }}>
            <b>{name}</b>
            <canvas data-win={String(from)} aria-hidden="true" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function Workflow() {
  return (
    <section class="pane" id="workflow" data-section="workflow">
      <div class="phead">
        <h2>Alerts that act</h2>
        <p>When this happens, do that.</p>
      </div>
      <div class="flow">
        <Alerts />
        <Today />
        <Windows />
      </div>
    </section>
  );
}
