import { ChartHost } from "../../components/ChartHost.tsx";
import { Readout } from "../../components/Readout.tsx";
import { readoutValues } from "../../lib/chart/readout.ts";
import { candles, initialOrders, ticketText, type TicketField } from "../../lib/home.ts";

const venues = ["Alpaca", "Binance", "Bybit", "Coinbase", "Hyperliquid", "IBKR", "Kraken", "OKX"];
const text = ticketText(initialOrders());

/** A ticket number; trading.client.ts rewrites it as orders move. */
function Field({ name }: { name: TicketField }) {
  return <span data-t={name}>{text[name]}</span>;
}

function Exit({ name, label, share }: { name: "sl" | "tp1" | "tp2"; label: string; share?: string }) {
  return (
    <div class="row">
      <span>
        {label} {share !== undefined && <small>{share}</small>}
      </span>
      <span class="v">
        <Field name={name} />{" "}
        <small class={name === "sl" ? "down" : "up"}>
          <Field name={`pl-${name}`} />
        </small>
      </span>
    </div>
  );
}

function Confirm() {
  return (
    <dialog class="host" data-confirm aria-label="Confirm order">
      <h4>
        <span class="mark-trust" title="Your trust mark" />
        Confirm order
        <span class="pb" data-confirm-acct>
          Paper
        </span>
      </h4>
      <div class="rows">
        <div class="row">
          Requested by<span>Order ticket</span>
        </div>
        <div class="row">
          Buy 0.25 BTC-USD
          <span class="v">
            <Field name="confirm-value" />
          </span>
        </div>
        <div class="row">
          Stop
          <span class="v down">
            <Field name="confirm-sl" />
          </span>
        </div>
        <div class="row">
          Take
          <span class="v up">
            <Field name="confirm-tp" />
          </span>
        </div>
        <div class="row">
          Max order value<span class="v">$25,000</span>
        </div>
      </div>
      <div class="acts">
        <button type="button" class="btn btn-quiet btn-lg" data-cancel>
          Cancel
        </button>
        <button type="button" class="btn btn-primary btn-lg" data-cancel>
          Confirm
        </button>
      </div>
    </dialog>
  );
}

function Ticket() {
  return (
    <div class="box ticket">
      <h3>
        Order ticket <span data-acct>Paper account</span>
      </h3>
      <div class="rows">
        <div class="row">
          <div class="seg">
            <button type="button" data-acct-v="paper" aria-pressed="true">
              Paper
            </button>
            <button type="button" data-acct-v="live" aria-pressed="false">
              Live
            </button>
          </div>
        </div>
        <div class="row">
          Buy limit
          <span class="v">
            <Field name="entry" />
          </span>
        </div>
        <div class="row">
          Size<span class="v">0.25 BTC</span>
        </div>
        <Exit name="sl" label="Stop" />
        <Exit name="tp1" label="TP1" share="50%" />
        <Exit name="tp2" label="TP2" share="50%" />
        <div class="row">
          Reward : risk
          <span class="v">
            <Field name="rr" />
          </span>
        </div>
      </div>
      <button type="button" class="btn btn-primary btn-lg cta" data-review>
        Review paper order
      </button>
      <Confirm />
    </div>
  );
}

function Safety() {
  return (
    <>
      <div class="safety">
        <div>
          OS keyring<small>Keys never touch plugins</small>
        </div>
        <div>
          Max order value<small>Set by you</small>
        </div>
        <div>
          Host confirmations<small>Marked with your trust mark</small>
        </div>
        <div>
          Paper is marked<small>Always</small>
        </div>
      </div>
      <div class="venues">
        <b>Exchanges and brokers</b>
        <span>{venues.join(" · ")}</span>
        <span class="end">No exchange pays for a place.</span>
      </div>
    </>
  );
}

export function Trading() {
  return (
    <section class="pane" id="trading" data-section="trading">
      <div class="phead">
        <h2>Trade from the chart</h2>
        <p>Live or paper. Drag orders into place.</p>
      </div>
      <div class="trade">
        <div class="stage t-stage">
          <ChartHost name="trade" label="Chart with a buy order, stop and two take-profits" />
          <Readout name="BTC-USD" meta="Sample · 1h" values={readoutValues(candles)} ohlc={false} />
          <span class="paper-badge" data-paper-badge>
            Paper
          </span>
        </div>
        <Ticket />
      </div>
      <Safety />
    </section>
  );
}
