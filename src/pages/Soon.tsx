// The coming-soon page achart.app shows until the app is out (the `soon` build, src/lib/build.ts).
// The page is one chart whose candles spell "Coming soon" (src/lib/lettering.ts); on a phone, two
// charts stacked, a word each. Without JavaScript it's the logo and the words as text.
import { ChartHost } from "../components/ChartHost.tsx";
import { Logo } from "../components/Logo.tsx";

export function Soon() {
  return (
    <section class="soon">
      <div class="soon-bar">
        <div class="soon-logo">
          <Logo />
        </div>
      </div>
      <h1 class="soon-title">Coming soon</h1>
      <div class="soon-pane">
        <ChartHost name="soon-0" label="Coming soon, drawn in candlesticks" />
      </div>
      <div class="soon-pane" aria-hidden="true">
        <ChartHost name="soon-1" hidden />
      </div>
      <div class="soon-foot">
        <a class="link soon-src" href="https://github.com/TJKDev1">
          GitHub
        </a>
      </div>
    </section>
  );
}
