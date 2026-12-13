// achart-app docs/NEUTRALITY.md as a page: the same rules, in fewer words where nothing is lost.
// Change the meaning only when that document changes.
const rules = [
  [
    "No favourites",
    "Exchange lists are alphabetical or in your own order. None is featured, and first-run setup doesn't pick one for you.",
  ],
  [
    "Same features for every exchange",
    "An exchange that pays us gets nothing extra, in the app or in the plugin API.",
  ],
  [
    "No push to trade",
    "No notifications, streaks, badges or prompts meant to make you trade more. The app can warn and ask you to confirm.",
  ],
  [
    "You pay the same",
    "We only join programs that pay out of the exchange's own fee. A program that raises your fee or changes how your orders are routed is refused.",
  ],
  ["No data for exchanges", "They get nothing about you beyond what an order needs."],
  [
    "No deals that shape the app",
    "An agreement that asks for exclusivity, a better place in the app, or another exchange's removal is refused.",
  ],
  [
    "Off until you turn it on",
    "The broker ID is off for every exchange. When you connect an exchange that runs a program, the app says so and offers to turn it on, once. Settings list every program, its broker ID and a switch for each exchange.",
  ],
  [
    "The marketplace too",
    "Once it exists, the same rules apply: nobody can pay for a place in search results or rankings.",
  ],
] as const;

export function Neutrality() {
  return (
    <div class="wrap">
      <section class="pane page neutral">
        <div class="phead">
          <h1>Neutrality</h1>
          <p>No exchange pays for a place.</p>
          <span class="tag">Decided 3 Dec 2026</span>
        </div>
        <p class="lede">
          {
            "When you turn on an exchange's broker program, your orders there carry our broker ID and the exchange pays us a share of the fee it already charges. We'd earn more if you traded more, so these rules keep that income from changing what the app shows or does. Breaking one is a bug."
          }
        </p>
        <ol class="rules">
          {rules.map(([title, text], i) => (
            <li key={title}>
              <span class="rn num" aria-hidden="true">
                {i + 1}
              </span>
              <div>
                <h2>{title}</h2>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <p class="check">
          The app is open source, so anyone can{" "}
          <a class="link" href="https://github.com/TJKDev1/achart-app">
            read the code
          </a>{" "}
          that adds the broker ID and check that it follows rule 7.
        </p>
      </section>
    </div>
  );
}
