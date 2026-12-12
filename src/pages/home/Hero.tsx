import { ChartHost } from "../../components/ChartHost.tsx";
import { Readout } from "../../components/Readout.tsx";
import { DownloadIcon, WindowsIcon } from "../../components/icons.tsx";
import { readoutValues } from "../../lib/chart/readout.ts";
import { downloadLabel } from "../../lib/download.ts";
import { candles } from "../../lib/home.ts";
import { release } from "../../lib/release.ts";
import { defaultTheme, themeIds, themeName } from "../../lib/theme/themes.ts";

function Pitch() {
  return (
    <div class="pitch" data-ob="bottom">
      <h1>
        Open charting.
        <br />
        Every part yours.
      </h1>
      <p>Free desktop charts and trading.</p>
      <div class="dl">
        <a class="btn btn-primary btn-lg" href="/download/" data-dl data-os="Windows">
          <WindowsIcon class="i-win" />
          <DownloadIcon class="i-dl" />
          {/* Before the release the button's text doesn't say where it goes. */}
          {!release.released && <span class="sr">Download: </span>}
          <span data-dl-label>{downloadLabel(release, "Windows")}</span>
        </a>
        <span class="alt" data-dl-alt>
          <a href="/download/">macOS</a> · <a href="/download/">Linux</a>
        </span>
      </div>
    </div>
  );
}

function ThemeBar() {
  return (
    <fieldset class="themebar" data-ob="bottom" data-needs-js>
      <legend class="lbl">Theme</legend>
      <div class="seg">
        {themeIds.map((id) => (
          <button
            key={id}
            type="button"
            data-set-theme={id}
            aria-pressed={id === defaultTheme ? "true" : "false"}
          >
            {themeName(id)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function Hero() {
  return (
    <section class="hero" data-hero aria-label="AChart">
      <ChartHost name="hero" label="Sample BTC-USD chart, 1 hour candles" />
      <Readout name="BTC-USD" meta="Sample · 1h" values={readoutValues(candles)} />
      <Pitch />
      <ThemeBar />
    </section>
  );
}
