import { $, onButton, press, showDialog, type Home } from "./context.ts";

type Action = "explain" | "pine" | "mtf";
const isAction = (v: string | undefined): v is Action => v === "explain" || v === "pine" || v === "mtf";

// Each answer as text and bold runs, built as DOM nodes.
const answers: Record<Action, Array<string | { b: string }>> = {
  explain: [
    "Labels where the ",
    { b: "9 EMA" },
    " crosses the ",
    { b: "21 EMA" },
    ", and alerts on the upward cross.",
  ],
  pine: ["Paste a Pine script. You get ChartScript back to review."],
  mtf: [{ b: "1h" }, " up · ", { b: "4h" }, " up · ", { b: "1d" }, " flat. Price above both EMAs."],
};

export function initScript(home: Home): void {
  const section = $("[data-section=script]");
  const out = $("[data-ai-out]", section);
  const permission = $("[data-perm]", section);
  let allowed = false;
  let pending: Action | null = null;

  const show = () => {
    if (!pending) return;
    out.replaceChildren(
      ...answers[pending].map((part) => {
        if (typeof part === "string") return part;
        const b = document.createElement("b");
        b.textContent = part.b;
        return b;
      }),
    );
    press("[data-ai]", (b) => b.dataset.ai === pending, section);
  };

  home.chart("script", { emaCross: true }, { barPx: 10, topMin: 56, rightPad: 4 });
  onButton(section, "[data-ai]", (b) => {
    if (!isAction(b.dataset.ai)) return;
    pending = b.dataset.ai;
    if (allowed) show();
    else showDialog(permission, true);
  });
  onButton(section, "[data-perm-ok]", () => {
    allowed = true;
    showDialog(permission, false);
    show();
  });
  onButton(section, "[data-perm-no]", () => {
    showDialog(permission, false);
  });
}
