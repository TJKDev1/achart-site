import { ChartHost } from "../../components/ChartHost.tsx";
import { Readout } from "../../components/Readout.tsx";
import { AppleIcon, ChevronUpIcon, DownloadIcon, LinuxIcon, WindowsIcon } from "../../components/icons.tsx";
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
        <div class="dlsplit">
          <a class="btn btn-primary btn-lg main" href="/download/" data-dl data-os="">
            <WindowsIcon class="i-os i-Windows" />
            <AppleIcon class="i-os i-macOS" />
            <LinuxIcon class="i-os i-Linux" />
            <DownloadIcon class="i-dl" />
            {/* Before the release the button's text doesn't say where it goes. */}
            {!release.released && <span class="sr">Download: </span>}
            <span data-dl-label>{downloadLabel(release)}</span>
          </a>
          <a class="btn btn-primary btn-lg chev" href="/download/" aria-label="Other downloads" data-dl-more>
            <ChevronUpIcon />
          </a>
        </div>
        <p class="dl-line num" data-dl-line />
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
