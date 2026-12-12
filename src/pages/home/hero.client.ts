import { watchHeader } from "../../browser/header.ts";
import { downloadLabel } from "../../lib/download.ts";
import { desktopOs, operatingSystems } from "../../lib/os.ts";
import { release } from "../../lib/release.ts";
import { $, type Home } from "./context.ts";

export function initHero(home: Home): void {
  const hero = $("[data-hero]");
  home.chart("hero", { volume: true, ma: true }, { barPx: 13, topMin: 76, rightPad: 10, frameTop: 64 });
  watchHeader(hero);

  // The download button names the visitor's desktop OS, or says it's not out yet; the others are
  // a click away. On a phone or ChromeOS it names none and lists all three.
  const os = desktopOs(navigator.userAgent);
  const button = $("[data-dl]", hero);
  button.dataset.os = os ?? "";
  $("[data-dl-label]", button).textContent = downloadLabel(release, os);
  const alt = $("[data-dl-alt]", hero);
  alt.replaceChildren();
  operatingSystems
    .filter((other) => other !== os)
    .forEach((other, i) => {
      if (i) alt.append(" · ");
      const link = document.createElement("a");
      link.href = "/download/";
      link.textContent = other;
      alt.append(link);
    });
}
