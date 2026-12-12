import { ChartHost } from "../../components/ChartHost.tsx";
import { CodeParts } from "../../components/Code.tsx";
import { Readout } from "../../components/Readout.tsx";
import { highlight } from "../../lib/code.ts";

const emaCross = `<k>indicator</k> <s>"EMA cross"</s> <k>on chart</k>

<k>input</k> fast = <n>9</n>  <s>"Fast"</s>
<k>input</k> slow = <n>21</n> <s>"Slow"</s>

<k>let</k> f = ema(close, fast)
<k>let</k> s = ema(close, slow)

plot(f, <s>"Fast"</s>)
plot(s, <s>"Slow"</s>, color: muted)

<k>when</k> crossover(f, s) {
    label(<s>"Up"</s>, price: low, color: up)
    alert(<s>"EMA {fast} crossed above {slow}"</s>)
}
<k>when</k> crossunder(f, s) {
    label(<s>"Down"</s>, price: high, color: down)
}`;

const aiActions = [
  ["explain", "Explain"],
  ["pine", "Convert from Pine"],
  ["mtf", "1h · 4h · 1d"],
] as const;

function Permission() {
  return (
    <dialog class="perm" data-perm aria-label="Permission">
      <h4>
        <span class="mark-trust" />
        AI analysis wants to
      </h4>
      <ul>
        <li>Send this chart and script to your AI provider</li>
      </ul>
      <div class="acts">
        <button type="button" class="btn btn-quiet" data-perm-no>
          Deny
        </button>
        <button type="button" class="btn btn-primary" data-perm-ok>
          Allow
        </button>
      </div>
    </dialog>
  );
}

function Editor() {
  return (
    <div class="box">
      <div class="tabs" role="tablist">
        <button type="button" role="tab" aria-selected="true">
          ema-cross.cs
        </button>
      </div>
      <pre class="code">
        <CodeParts parts={highlight(emaCross)} />
      </pre>
      <div class="ai">
        <span>AI</span>
        {aiActions.map(([key, label]) => (
          <button key={key} type="button" class="chip" data-ai={key} aria-pressed="false">
            {label}
          </button>
        ))}
      </div>
      <div class="ai-out" data-ai-out aria-live="polite" />
      <Permission />
    </div>
  );
}

export function Script() {
  return (
    <section class="pane" id="script" data-section="script">
      <div class="phead">
        <h2>Write your own</h2>
        <p>ChartScript, with AI help when you ask.</p>
      </div>
      <div class="split">
        <Editor />
        <div class="stage s-stage">
          <ChartHost name="script" label="What the script draws" />
          <Readout name="EMA cross" meta="9 · 21" />
        </div>
      </div>
    </section>
  );
}
